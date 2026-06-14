# Freecom AI — Open-Source AI-Agents-powered eCommerce Platform (Digital Downloads & Single Vendor)

Freecom AI is a powerful **AI-Agents-powered eCommerce Platform** optimized for single-vendor stores and digital downloads. It utilizes an advanced agent orchestration system, multi-model LLM intelligence, and extensive tool integrations to automate the day-to-day operations of running an online storefront.

Freecom AI follows an **Open-Core** model. You can self-host the core platform and the base AI Agent for free, and connect to **Freecom Cloud** to unlock a specialized swarm of premium agents.

---

## 🏗️ Architecture: Open-Core & Hybrid Cloud

Our platform is built on a modern, scalable stack split into two tiers:

### 1. The Open-Source Core (Self-Hosted)

The core engine is open-source and can be hosted entirely on your own infrastructure. It provides a full single-vendor storefront optimized for digital downloads, including payment checkout, digital file delivery, and our foundational **Store Manager Agent**.

- **Tech Stack**: Next.js, Supabase (PostgreSQL, RLS), Trigger.dev (for background execution), and Composio.dev / Zernio API for integrations.
- **Open-Source Agent**: The **Store Manager Agent** can handle basic product sync, inventory management, and store oversight.

### 2. Freecom Cloud (Premium Agents)

For advanced, specialized automation, Freecom AI offers a Hybrid Cloud approach. By purchasing a Freecom Cloud license, your self-hosted core can connect to our secure, hosted agent APIs. This protects complex proprietary agent logic while offloading heavy background execution from your infrastructure.

- **The Premium Swarm Includes**:
  - **SEO Agent**: Monitors Search Console, runs site audits, and optimizes on-page content.
  - **Content Agent**: Drafts and publishes blogs and newsletters.
  - **Marketing Agent**: Manages ad campaigns (Meta, Google) and email flows.
  - **Analytics Agent**: Monitors traffic and performance anomalies.
  - **Customer Agent**: Handles support tickets and CRM updates.
  - **Creative, Pricing, and Research Agents**.

---

## 🛡️ Safety & Control Mechanisms

### 1. Human-in-the-Loop (HITL)

You are always in control. When starting a new task, choose the execution mode:

- **🤖 Autonomous Mode**: The agent executes all actions independently. Best for low-risk research or drafting.
- **👤 Supervised Mode**: The agent pauses before executing any state-modifying action (e.g., updating a database, sending emails, or posting to social). You receive a notification to review and **Approve**, **Reject**, or **Modify** the action before the agent proceeds.

### 2. Budget Guardrails

To prevent runaway LLM costs:

- **Session Budgets**: Each session has a defined budget limit.
- **Monthly Caps**: Admin-configurable monthly budget caps to pause agents if reached.
- **Kill Switch**: Instantly halt any running agent session.

### 3. Role-Based Access Control (RBAC)

- **Super Admin**: Full access to settings, budgets, and all operations.
- **Agent Operator**: Can create sessions and approve HITL requests.
- **Agent Viewer**: Read-only access to view reasoning traces and outcomes.

---

## 🔌 Core Integrations

The open-source core leverages powerful integration platforms to give the Store Manager Agent access to your tools:

- **Composio.dev**: Handles OAuth and API connections for business tools (Shopify, Stripe, Google Analytics, Gmail, Slack, HubSpot, GitHub, etc.).
- **Zernio API**: Enables direct control across social media platforms (Twitter/X, Instagram, LinkedIn, TikTok, YouTube, etc.).

---

## 🚀 Getting Started (Self-Hosted Core)

### Prerequisites

You will need the following API keys to run the open-source core:

1. **Trigger.dev Cloud Account** (`TRIGGER_SECRET_KEY`, `TRIGGER_PROJECT_REF`) for background jobs.
2. **OpenRouter Account** (`OPENROUTER_API_KEY`) for multi-model LLM routing.
3. **Composio.dev Account** (`COMPOSIO_API_KEY`) for business integrations.
4. **Zernio API Account** (`ZERNIO_API_KEY`) for social media.
5. **Supabase Project** (Database URL, Service Role Key) for database and auth.

### Local Development Setup

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and populate your keys:

   ```env
   TRIGGER_SECRET_KEY=tr_dev_...
   TRIGGER_PROJECT_REF=proj_...
   OPENROUTER_API_KEY=sk-or-...
   COMPOSIO_API_KEY=comp_...
   ZERNIO_API_KEY=sk_...
   # Add your Supabase and other keys
   ```

3. Apply the database migrations to your Supabase instance:

   ```bash
   # Ensure you have the Supabase CLI installed
   supabase db push
   ```

4. Start the Next.js development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) with your browser. Navigate to the Admin Dashboard to access the **Agent Command Center**.

### Connecting to Freecom Cloud (Premium)

_(Coming Soon)_ To unlock the Premium Swarm (SEO, Content, Marketing, etc.), you will be able to enter your Freecom Cloud License Key in the Admin Dashboard Settings.

## 📚 Learn More

- [Trigger.dev v4 Documentation](https://trigger.dev/docs)
- [OpenRouter API Documentation](https://openrouter.ai/docs)
- [Composio.dev Documentation](https://composio.dev/docs)
- [Zernio API Documentation](https://docs.zernio.com)
- [Next.js Documentation](https://nextjs.org/docs)
