import type { ZernioPlatform } from "./types";

// ============================================================================
// ZERNIO SOCIAL PROVIDER
// Unified social media control across 15 platforms
// ============================================================================

// Which agents use Zernio (and which platforms)
export const AGENT_SOCIAL_PLATFORMS: Record<string, ZernioPlatform[]> = {
  content: ["twitter", "instagram", "linkedin", "bluesky", "threads", "reddit"],
  marketing: [
    "twitter",
    "instagram",
    "facebook",
    "linkedin",
    "tiktok",
    "pinterest",
    "googlebusiness",
  ],
  creative: ["instagram", "tiktok", "youtube", "pinterest", "snapchat"],
  customer: ["whatsapp", "discord", "telegram"],
};

interface ZernioProfile {
  _id: string;
  name: string;
  description?: string;
}

interface ZernioAccount {
  _id: string;
  platform: ZernioPlatform;
  username?: string;
  profile_id: string;
}

interface ZernioPost {
  _id: string;
  content: string;
  status: "draft" | "scheduled" | "published" | "failed";
  scheduled_for?: string;
  platforms: { platform: ZernioPlatform; accountId: string }[];
  created_at: string;
}

interface CreatePostParams {
  content: string;
  platforms: { platform: ZernioPlatform; accountId: string }[];
  scheduledFor?: string;
  timezone?: string;
  publishNow?: boolean;
  mediaUrls?: string[];
}

export class ZernioSocialProvider {
  private apiKey: string;
  private baseUrl = "https://zernio.com/api/v1";

  constructor() {
    const key = process.env.ZERNIO_API_KEY;
    if (!key) throw new Error("ZERNIO_API_KEY is not set");
    this.apiKey = key;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Zernio API error ${res.status}: ${errorText}`);
    }

    return res.json();
  }

  // ---- Profile Management ----

  async listProfiles(): Promise<ZernioProfile[]> {
    const data = await this.request<{ profiles: ZernioProfile[] }>("/profiles");
    return data.profiles;
  }

  async createProfile(name: string, description?: string): Promise<ZernioProfile> {
    const data = await this.request<{ profile: ZernioProfile }>("/profiles", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    });
    return data.profile;
  }

  // ---- Account Management ----

  async listAccounts(profileId?: string): Promise<ZernioAccount[]> {
    const query = profileId ? `?profileId=${profileId}` : "";
    const data = await this.request<{ accounts: ZernioAccount[] }>(
      `/accounts${query}`
    );
    return data.accounts;
  }

  async connectPlatform(
    platform: ZernioPlatform,
    profileId: string
  ): Promise<{ authUrl: string }> {
    const data = await this.request<{ authUrl: string }>(
      `/connect/${platform}?profileId=${profileId}`
    );
    return data;
  }

  // ---- Post Management ----

  async createPost(params: CreatePostParams): Promise<ZernioPost> {
    const body: Record<string, unknown> = {
      content: params.content,
      platforms: params.platforms,
    };

    if (params.scheduledFor) {
      body.scheduledFor = params.scheduledFor;
      body.timezone = params.timezone || "UTC";
    }
    if (params.publishNow) body.publishNow = true;

    const data = await this.request<{ post: ZernioPost }>("/posts", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return data.post;
  }

  async createDraft(
    content: string,
    platforms: { platform: ZernioPlatform; accountId: string }[]
  ): Promise<ZernioPost> {
    return this.createPost({ content, platforms });
  }

  async listPosts(filters?: {
    status?: string;
    profileId?: string;
    limit?: number;
  }): Promise<ZernioPost[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.set("status", filters.status);
    if (filters?.profileId) params.set("profileId", filters.profileId);
    if (filters?.limit) params.set("limit", String(filters.limit));

    const query = params.toString() ? `?${params.toString()}` : "";
    const data = await this.request<{ posts: ZernioPost[] }>(`/posts${query}`);
    return data.posts;
  }

  async deletePost(postId: string): Promise<void> {
    await this.request(`/posts/${postId}`, { method: "DELETE" });
  }

  // ---- Analytics ----

  async getAnalytics(
    accountId: string,
    period?: string
  ): Promise<Record<string, unknown>> {
    const query = period ? `?period=${period}` : "";
    return this.request(`/analytics/${accountId}${query}`);
  }
}

// Singleton
let _zernio: ZernioSocialProvider | null = null;

export function getZernioProvider(): ZernioSocialProvider {
  if (!_zernio) {
    _zernio = new ZernioSocialProvider();
  }
  return _zernio;
}
