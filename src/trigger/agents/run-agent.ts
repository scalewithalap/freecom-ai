import { task, wait, logger } from "@trigger.dev/sdk";
import { getOpenRouterClient } from "@/lib/agents/openrouter";
import { getGuardian } from "@/lib/agents/guardian";
import { getAgentNotifier } from "@/lib/agents/notifications";
import type { SessionMode, AgentType } from "@/lib/agents/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// ============================================================================
// MAIN AGENT EXECUTION TASK (Durable via Trigger.dev v4 Cloud)
// Uses wait.forToken() for HITL (Supervised Mode) approval pauses.
// ============================================================================

interface RunAgentPayload {
  session_id: string;
  goal: string;
  agent_type: AgentType;
  mode: SessionMode;
  model_tier?: "fast" | "balanced" | "frontier" | "creative";
  budget_limit_usd?: number;
}

type ApprovalResult = {
  decision: "approved" | "rejected" | "modified";
  notes?: string;
  modified_action?: Record<string, unknown>;
};

export const runAgentTask = task({
  id: "run-agent",
  retry: {
    maxAttempts: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
    factor: 2,
  },
  queue: {
    concurrencyLimit: 5, // max concurrent agent runs
  },
  maxDuration: 600, // 10 minutes max per run
  run: async (payload: RunAgentPayload) => {
    const supabase = createServerSupabaseClient();
    const openrouter = getOpenRouterClient();
    const guardian = getGuardian();
    const notifier = getAgentNotifier();

    logger.info("Starting agent run", {
      session_id: payload.session_id,
      agent_type: payload.agent_type,
      mode: payload.mode,
    });

    // 1. Update session status to running
    await (supabase as any)
      .from("agent_sessions")
      .update({ status: "running", started_at: new Date().toISOString() })
      .eq("id", payload.session_id);

    // 2. Create run record
    const { data: run } = await (supabase as any)
      .from("agent_runs")
      .insert({
        session_id: payload.session_id,
        agent_type: payload.agent_type,
        status: "running",
        input: { goal: payload.goal },
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (!run) {
      throw new Error("Failed to create agent run record");
    }

    try {
      // 3. ReAct loop — Reason + Act
      let iteration = 0;
      const maxIterations = 50;
      const reasoningTrace: {
        thought: string;
        action?: string;
        observation?: string;
        timestamp: string;
      }[] = [];
      const toolsUsed: string[] = [];

      while (iteration < maxIterations) {
        iteration++;
        logger.info(`Iteration ${iteration}/${maxIterations}`);

        // Check budget before each iteration
        const budgetCheck = await guardian.checkBudget(
          payload.session_id,
          0.01
        );
        if (!budgetCheck.allowed) {
          logger.warn("Budget exhausted", { reason: budgetCheck.reason });
          await notifier.budgetExceeded(0);
          reasoningTrace.push({
            thought: `Budget exhausted: ${budgetCheck.reason}`,
            timestamp: new Date().toISOString(),
          });
          break;
        }

        // Update run status to thinking
        await (supabase as any)
          .from("agent_runs")
          .update({ status: "thinking" })
          .eq("id", run.id);

        // Think: ask LLM what to do next
        const thinkResult = await openrouter.chat({
          modelTier: payload.model_tier || "balanced",
          messages: [
            {
              role: "system",
              content: buildSystemPrompt(
                payload.agent_type,
                payload.goal,
                payload.mode
              ),
            },
            {
              role: "user",
              content: buildUserPrompt(payload.goal, reasoningTrace),
            },
          ],
          temperature: 0.3,
        });

        // Track cost
        await guardian.recordCost({
          session_id: payload.session_id,
          run_id: run.id,
          cost_type: "llm",
          amount_usd: thinkResult.cost_usd,
          model: thinkResult.model_used,
          tokens_input: thinkResult.tokens_input,
          tokens_output: thinkResult.tokens_output,
        });

        const response =
          thinkResult.response.choices[0]?.message?.content || "";

        // Check if done
        if (response.toUpperCase().includes("DONE")) {
          reasoningTrace.push({
            thought: response,
            timestamp: new Date().toISOString(),
          });
          logger.info("Agent signaled DONE");
          break;
        }

        reasoningTrace.push({
          thought: response,
          timestamp: new Date().toISOString(),
        });

        // ================================================================
        // SUPERVISED MODE: HITL Approval via wait.forToken()
        // ================================================================
        if (payload.mode === "supervised") {
          // Check if the agent is proposing a state-modifying action
          const proposedAction = extractProposedAction(response);

          if (proposedAction && (await guardian.shouldPause(payload.mode, proposedAction.tool))) {
            logger.info("Supervised mode: pausing for approval", {
              tool: proposedAction.tool,
            });

            // Update status
            await (supabase as any)
              .from("agent_sessions")
              .update({ status: "waiting_approval" })
              .eq("id", payload.session_id);

            await (supabase as any)
              .from("agent_runs")
              .update({ status: "waiting_approval" })
              .eq("id", run.id);

            // Create waitpoint token (Trigger.dev v4 HITL)
            const approvalToken = await wait.createToken({
              timeout: "24h",
              tags: [
                `session:${payload.session_id}`,
                `agent:${payload.agent_type}`,
              ],
            });

            // Create approval record in our DB
            await (supabase as any).from("agent_approvals").insert({
              session_id: payload.session_id,
              run_id: run.id,
              approval_type: categorizeAction(proposedAction.tool),
              title: `${payload.agent_type} agent wants to: ${proposedAction.tool}`,
              description: proposedAction.reasoning || response,
              proposed_action: {
                tool: proposedAction.tool,
                input: proposedAction.input || {},
                expected_outcome: proposedAction.expectedOutcome || "",
                reasoning: proposedAction.reasoning || response,
              },
              trigger_waitpoint_id: approvalToken.id,
            });

            // Notify team
            await notifier.approvalNeeded(
              payload.session_id,
              payload.agent_type,
              `${proposedAction.tool}: ${proposedAction.reasoning || "Review required"}`
            );

            // ⏸️ PAUSE — Suspend run until token is completed
            const approvalResult =
              await wait.forToken<ApprovalResult>(approvalToken);

            // Resume
            if (approvalResult.ok) {
              const { decision, notes, modified_action } =
                approvalResult.output;
              logger.info("Approval received", { decision, notes });

              if (decision === "rejected") {
                reasoningTrace.push({
                  thought: `Action "${proposedAction.tool}" was REJECTED by reviewer. Notes: ${notes || "none"}`,
                  observation: "Skipping this action.",
                  timestamp: new Date().toISOString(),
                });
                continue;
              }

              if (decision === "modified" && modified_action) {
                reasoningTrace.push({
                  thought: `Action "${proposedAction.tool}" was MODIFIED by reviewer. Adjusting...`,
                  observation: JSON.stringify(modified_action),
                  timestamp: new Date().toISOString(),
                });
              }

              // Approved or modified — continue execution
              reasoningTrace.push({
                thought: `Action "${proposedAction.tool}" was APPROVED.`,
                timestamp: new Date().toISOString(),
              });
            } else {
              // Token timed out
              logger.warn("Approval timed out after 24h");
              reasoningTrace.push({
                thought: `Approval for "${proposedAction.tool}" timed out. Skipping.`,
                timestamp: new Date().toISOString(),
              });
              continue;
            }

            // Restore status
            await (supabase as any)
              .from("agent_sessions")
              .update({ status: "running" })
              .eq("id", payload.session_id);

            await (supabase as any)
              .from("agent_runs")
              .update({ status: "running" })
              .eq("id", run.id);
          }
        }

        // Update run with latest trace
        await (supabase as any)
          .from("agent_runs")
          .update({
            reasoning_trace: reasoningTrace,
            tools_used: toolsUsed,
          })
          .eq("id", run.id);
      }

      // 4. Complete
      const totalCost = reasoningTrace.length * 0.001; // approximate
      await (supabase as any)
        .from("agent_runs")
        .update({
          status: "completed",
          output: {
            reasoning_trace: reasoningTrace,
            iterations: iteration,
          },
          reasoning_trace: reasoningTrace,
          tools_used: toolsUsed,
          completed_at: new Date().toISOString(),
          duration_ms: Date.now() - new Date(run.started_at).getTime(),
        })
        .eq("id", run.id);

      await (supabase as any)
        .from("agent_sessions")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          result: {
            summary:
              reasoningTrace[reasoningTrace.length - 1]?.thought ||
              "Completed",
            iterations: iteration,
          },
        })
        .eq("id", payload.session_id);

      // Notify team
      const { data: session } = await (supabase as any)
        .from("agent_sessions")
        .select("title")
        .eq("id", payload.session_id)
        .single();

      await notifier.sessionCompleted(
        payload.session_id,
        session?.title || "Agent Task"
      );

      logger.info("Agent run completed successfully", {
        iterations: iteration,
        cost_usd: totalCost,
      });

      return { success: true, iterations: iteration };
    } catch (error) {
      // Handle failure
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      logger.error("Agent run failed", { error: errorMessage });

      await (supabase as any)
        .from("agent_runs")
        .update({
          status: "failed",
          error_message: errorMessage,
          completed_at: new Date().toISOString(),
        })
        .eq("id", run.id);

      await (supabase as any)
        .from("agent_sessions")
        .update({
          status: "failed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", payload.session_id);

      const { data: session } = await (supabase as any)
        .from("agent_sessions")
        .select("title")
        .eq("id", payload.session_id)
        .single();

      await notifier.sessionFailed(
        payload.session_id,
        session?.title || "Agent Task",
        errorMessage
      );

      throw error;
    }
  },

  onSuccess: async ({ output }) => {
    logger.info("Agent task succeeded", output);
  },

  onFailure: async ({ error }) => {
    logger.error("Agent task failed permanently", { error });
  },
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function buildSystemPrompt(
  agentType: string,
  goal: string,
  mode: SessionMode
): string {
  return `You are a specialized ${agentType} agent for an eCommerce platform.

Your goal: ${goal}

Mode: ${mode === "supervised" ? "SUPERVISED — Your state-modifying actions will be reviewed by a human before execution." : "AUTONOMOUS — You can execute all actions independently."}

Instructions:
- Think step by step about how to accomplish the goal.
- Clearly describe what action you want to take and why.
- If you need to perform a state-modifying action (database writes, sending emails, posting to social media, etc.), clearly describe the proposed action.
- Format proposed actions as: ACTION: <tool_name> | REASON: <why> | INPUT: <parameters>
- When the goal is fully accomplished, respond with "DONE" followed by a summary.
- Be thorough but efficient. Don't repeat actions unnecessarily.`;
}

function buildUserPrompt(
  goal: string,
  trace: { thought: string; action?: string; observation?: string }[]
): string {
  const previousSteps =
    trace.length > 0
      ? trace
          .map(
            (s, i) =>
              `Step ${i + 1}:\n  Thought: ${s.thought}${s.action ? `\n  Action: ${s.action}` : ""}${s.observation ? `\n  Result: ${s.observation}` : ""}`
          )
          .join("\n\n")
      : "No previous steps yet.";

  return `Goal: ${goal}

Previous steps:
${previousSteps}

What should you do next? If the goal is complete, say DONE with a summary.`;
}

function extractProposedAction(response: string): {
  tool: string;
  reasoning?: string;
  input?: Record<string, unknown>;
  expectedOutcome?: string;
} | null {
  // Look for ACTION: pattern in the response
  const actionMatch = response.match(
    /ACTION:\s*(\S+)\s*\|\s*REASON:\s*(.+?)(?:\s*\|\s*INPUT:\s*(.+))?$/im
  );

  if (actionMatch) {
    let input: Record<string, unknown> = {};
    if (actionMatch[3]) {
      try {
        input = JSON.parse(actionMatch[3]);
      } catch {
        input = { raw: actionMatch[3] };
      }
    }

    return {
      tool: actionMatch[1],
      reasoning: actionMatch[2]?.trim(),
      input,
    };
  }

  return null;
}

function categorizeAction(
  toolName: string
): "data_write" | "content_publish" | "email_send" | "social_post" | "external_api" | "financial" | "bulk_operation" {
  const lowerTool = toolName.toLowerCase();

  if (
    lowerTool.includes("social") ||
    lowerTool.includes("post") ||
    lowerTool.includes("zernio")
  )
    return "social_post";
  if (lowerTool.includes("email") || lowerTool.includes("send"))
    return "email_send";
  if (
    lowerTool.includes("publish") ||
    lowerTool.includes("content") ||
    lowerTool.includes("blog")
  )
    return "content_publish";
  if (lowerTool.includes("price") || lowerTool.includes("payment"))
    return "financial";
  if (lowerTool.includes("bulk") || lowerTool.includes("batch"))
    return "bulk_operation";
  if (
    lowerTool.includes("write") ||
    lowerTool.includes("update") ||
    lowerTool.includes("delete") ||
    lowerTool.includes("insert")
  )
    return "data_write";

  return "external_api";
}
