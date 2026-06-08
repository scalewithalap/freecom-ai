import {
  MODEL_TIERS,
  type ModelTier,
  type OpenRouterMessage,
  type OpenRouterResponse,
} from "./types";

// ============================================================================
// OPENROUTER CLIENT
// ============================================================================

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

interface ChatCompletionOptions {
  model?: string;
  modelTier?: ModelTier;
  messages: OpenRouterMessage[];
  temperature?: number;
  max_tokens?: number;
  tools?: OpenRouterToolDef[];
  tool_choice?: "auto" | "none" | { type: "function"; function: { name: string } };
  response_format?: { type: "json_object" };
  stream?: boolean;
}

interface OpenRouterToolDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface CompletionResult {
  response: OpenRouterResponse;
  cost_usd: number;
  model_used: string;
  tokens_input: number;
  tokens_output: number;
}

/**
 * Lightweight OpenRouter client — no SDK needed.
 * OpenRouter's API is OpenAI-compatible, so we call it directly via fetch.
 */
export class OpenRouterClient {
  private apiKey: string;
  private siteUrl: string;

  constructor() {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new Error("OPENROUTER_API_KEY is not set");
    this.apiKey = key;
    this.siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://localhost:3000";
  }

  /**
   * Send a chat completion request to OpenRouter.
   */
  async chat(options: ChatCompletionOptions): Promise<CompletionResult> {
    const model = options.model || MODEL_TIERS[options.modelTier || "balanced"];

    const body: Record<string, unknown> = {
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
    };

    if (options.max_tokens) body.max_tokens = options.max_tokens;
    if (options.tools) body.tools = options.tools;
    if (options.tool_choice) body.tool_choice = options.tool_choice;
    if (options.response_format) body.response_format = options.response_format;

    const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": this.siteUrl,
        "X-Title": "freecom-ai-agents",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`OpenRouter API error ${res.status}: ${errorText}`);
    }

    const data: OpenRouterResponse = await res.json();

    // Calculate cost from generation metadata (if available)
    const usage = data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };

    return {
      response: data,
      cost_usd: await this.estimateCost(model, usage.prompt_tokens, usage.completion_tokens),
      model_used: model,
      tokens_input: usage.prompt_tokens,
      tokens_output: usage.completion_tokens,
    };
  }

  /**
   * Chat with streaming response (returns a ReadableStream).
   */
  async chatStream(options: ChatCompletionOptions): Promise<ReadableStream<string>> {
    const model = options.model || MODEL_TIERS[options.modelTier || "balanced"];

    const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": this.siteUrl,
        "X-Title": "freecom-ai-agents",
      },
      body: JSON.stringify({
        model,
        messages: options.messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.max_tokens,
        stream: true,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`OpenRouter streaming error ${res.status}: ${errorText}`);
    }

    return res.body as unknown as ReadableStream<string>;
  }

  /**
   * Structured output — ask for JSON response and parse it.
   */
  async chatJSON<T>(options: Omit<ChatCompletionOptions, "response_format">): Promise<{
    data: T;
    cost_usd: number;
    model_used: string;
  }> {
    const result = await this.chat({
      ...options,
      response_format: { type: "json_object" },
    });

    const content = result.response.choices[0]?.message?.content || "{}";

    // Try to parse JSON from response (handling markdown code blocks)
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
    const jsonStr = jsonMatch[1]?.trim() || content;

    return {
      data: JSON.parse(jsonStr) as T,
      cost_usd: result.cost_usd,
      model_used: result.model_used,
    };
  }

  /**
   * Estimate cost based on model pricing (approximate).
   * OpenRouter returns actual costs in the generation endpoint,
   * but we estimate for budget enforcement before completion.
   */
  private async estimateCost(
    model: string,
    inputTokens: number,
    outputTokens: number
  ): Promise<number> {
    // Approximate pricing per 1M tokens (as of 2026)
    const pricing: Record<string, { input: number; output: number }> = {
      "google/gemini-2.5-flash": { input: 0.15, output: 0.60 },
      "anthropic/claude-sonnet-4": { input: 3.0, output: 15.0 },
      "anthropic/claude-opus-4": { input: 15.0, output: 75.0 },
      "openai/gpt-4o": { input: 2.5, output: 10.0 },
    };

    const modelPricing = pricing[model] || { input: 1.0, output: 3.0 };

    return (
      (inputTokens / 1_000_000) * modelPricing.input +
      (outputTokens / 1_000_000) * modelPricing.output
    );
  }
}

// Singleton instance
let _client: OpenRouterClient | null = null;

export function getOpenRouterClient(): OpenRouterClient {
  if (!_client) {
    _client = new OpenRouterClient();
  }
  return _client;
}
