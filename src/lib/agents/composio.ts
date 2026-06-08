// ============================================================================
// COMPOSIO TOOL PROVIDER
// External tool integration for analytics, CRM, eCommerce, email, productivity
// Social media is handled by Zernio — NOT Composio.
// ============================================================================

// Agent → Composio toolkit mapping (NO social media)
export const AGENT_TOOLKITS: Record<string, string[]> = {
  content: ["GMAIL", "NOTION"],
  seo: ["GOOGLE_SEARCH_CONSOLE", "GOOGLE_ANALYTICS", "FIRECRAWL"],
  analytics: ["GOOGLE_ANALYTICS", "GOOGLE_SHEETS", "POSTHOG", "VERCEL"],
  marketing: [
    "KLAVIYO",
    "MAILCHIMP",
    "GOOGLE_ADS",
    "META_ADS",
    "GOOGLE_CALENDAR",
  ],
  product: ["SHOPIFY", "STRIPE", "GOOGLE_SHEETS"],
  customer: ["HUBSPOT", "ZENDESK", "INTERCOM", "STRIPE", "SHOPIFY"],
  creative: ["META_ADS"],
  pricing: ["SHOPIFY", "STRIPE", "GOOGLE_SHEETS"],
  research: ["FIRECRAWL", "NOTION", "GITHUB", "GOOGLE_SHEETS"],
  competitive: ["FIRECRAWL", "SIMILARWEB", "GOOGLE_ANALYTICS"],
};

interface Connection {
  id: string;
  appName: string;
  status: string;
}

interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export class ComposioToolProvider {
  private apiKey: string;
  private baseUrl = "https://backend.composio.dev/api/v1";

  constructor() {
    const key = process.env.COMPOSIO_API_KEY;
    if (!key) throw new Error("COMPOSIO_API_KEY is not set");
    this.apiKey = key;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        "X-API-Key": this.apiKey,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Composio API error ${res.status}: ${errorText}`);
    }

    return res.json();
  }

  /**
   * Get available tools for a specific agent type.
   */
  async getToolsForAgent(agentType: string): Promise<string[]> {
    return AGENT_TOOLKITS[agentType] || [];
  }

  /**
   * Execute a Composio tool action.
   */
  async execute(
    actionSlug: string,
    args: Record<string, unknown>,
    connectedAccountId: string
  ): Promise<ToolResult> {
    try {
      const data = await this.request<ToolResult>(
        `/actions/${actionSlug}/execute`,
        {
          method: "POST",
          body: JSON.stringify({
            connectedAccountId,
            input: args,
          }),
        }
      );
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * List all connected accounts/apps.
   */
  async listConnections(): Promise<Connection[]> {
    const data = await this.request<{ items: Connection[] }>(
      "/connectedAccounts"
    );
    return data.items || [];
  }

  /**
   * Initiate OAuth flow for connecting a new app.
   */
  async connectApp(
    appName: string,
    redirectUrl?: string
  ): Promise<{ redirectUrl: string; connectionId: string }> {
    const data = await this.request<{
      redirectUrl: string;
      connectedAccountId: string;
    }>("/connectedAccounts", {
      method: "POST",
      body: JSON.stringify({
        integrationId: appName.toLowerCase(),
        redirectUrl:
          redirectUrl ||
          `${process.env.NEXT_PUBLIC_SITE_URL}/admin/agents/settings`,
      }),
    });

    return {
      redirectUrl: data.redirectUrl,
      connectionId: data.connectedAccountId,
    };
  }
}

// Singleton
let _composio: ComposioToolProvider | null = null;

export function getComposioProvider(): ComposioToolProvider {
  if (!_composio) {
    _composio = new ComposioToolProvider();
  }
  return _composio;
}
