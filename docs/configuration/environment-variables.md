# Environment Variables

This document explains the environment variables found in `env.example`.

## Site Configuration

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | The public URL of your site (e.g., `https://unistack.com`). Used for SEO, authentication redirects, and email links. |

## Authentication (Clerk)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public key from Clerk dashboard. |
| `CLERK_SECRET_KEY` | Secret key from Clerk dashboard. **Keep secret.** |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Path to login page (default: `/login`). |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Path to signup page (default: `/signup`). |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Redirect after login (default: `/account`). |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Redirect after signup (default: `/account`). |

## Payments (Paddle)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Client-side token for Paddle.js. |
| `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | `sandbox` for testing, `production` for live. |
| `PADDLE_WEBHOOK_SECRET` | Secret to verify webhooks from Paddle. |

## Database (Supabase)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anonymous key. Safe for client-side. |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret service role key. Bypasses RLS. **Keep secret.** |

## Email (AWS SES)

| Variable | Description |
| :--- | :--- |
| `AWS_ACCESS_KEY_ID` | AWS IAM user access key. |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM user secret key. |
| `AWS_REGION` | AWS region (e.g., `us-east-1`). |

## Notifications (Web Push)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public key for browser push notifications. |
| `VAPID_PRIVATE_KEY` | Private key for push notifications. |

## AI Services

| Variable | Description |
| :--- | :--- |
| `GEMINI_API_KEY` | Google Gemini API key for AI features. |
| `SERPER_API_KEY` | Serper API key for search capabilities. |

## Admin & Security

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_ADMIN_EMAILS` | Comma-separated list of emails that have admin access. |
| `CRON_SECRET` | Secret key to protect cron job API endpoints. |
| `NODE_ENV` | `development` or `production`. |
