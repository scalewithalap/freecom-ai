# Zero-to-Launch: The Ultimate Deployment Manual

**Welcome.** This guide takes you from "zero" to a fully functional, live e-commerce platform without any coding. Follow these steps linearly for a successful launch.

---

## 🛑 Phase 0: Account Setup
Set up the services that power your platform.

| Service | Purpose | Link |
| :--- | :--- | :--- |
| **GitHub** | Code repository | [github.com](https://github.com) |
| **Supabase** | Database | [supabase.com](https://supabase.com) |
| **Clerk** | User authentication | [clerk.com](https://clerk.com) |
| **Paddle** | Payment processing | [paddle.com](https://paddle.com) |
| **AWS** | Email sending (SES) | [aws.amazon.com](https://aws.amazon.com) |
| **Vercel** | Hosting | [vercel.com](https://vercel.com) *(Sign up with GitHub)* |

---

## 🚀 Phase 1: Database Setup (Supabase)

1.  **Create Project**: Log in → Click **"New Project"** → Name it, set a database password, choose a region.
2.  **Run Schema Migration**:
    *   Go to **SQL Editor** (left sidebar, terminal icon).
    *   Click **"New Query"**.
    *   Paste the contents of [supabase/zeroheadache_complete_schema.sql](file:///c:/Users/alapp/Desktop/zeroheadache/supabase/zeroheadache_complete_schema.sql) from your codebase.
    *   Click **"Run"**. ✅ Success = "No rows returned".
3.  **Copy Keys** (Settings → API):
    | env.example Name | Supabase Label |
    | :--- | :--- |
    | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
    | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / `public` key |
    | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (**Secret!**) |

---

## 🔐 Phase 2: Authentication (Clerk)

1.  **Create Application**: Log in → **"Create Application"** → Enable **Google** & **Email** sign-in.
2.  **Copy Keys**:
    | env.example Name | Clerk Label |
    | :--- | :--- |
    | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Publishable Key |
    | `CLERK_SECRET_KEY` | Secret Key |
3.  **Configure Paths** (Configure → Paths):
    *   Sign in: `/login` | Sign up: `/signup`
    *   After sign in/up: `/account`

---

## 💳 Phase 3: Payments (Paddle)

1.  **Get Credentials** (Sandbox Dashboard → Developer Tools → Authentication):
    | env.example Name | Value |
    | :--- | :--- |
    | `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Client Token |
    | `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | `sandbox` |
2.  **Webhook** (Developer Tools → Notifications):
    *   Create destination: `https://your-site.vercel.app/api/webhooks/paddle`
    *   Copy the **Secret Key** → `PADDLE_WEBHOOK_SECRET`

---

## ✉️ Phase 4: Email Setup (AWS SES)

1.  **Access SES**: Log in to AWS Console → Search for **SES** → Select your region.
2.  **Verify Identity**: In SES, verify your sending email/domain under **Verified Identities**.
3.  **Create IAM User for API Access**:
    *   Go to **IAM** → **Users** → **Create User**.
    *   Attach policy: `AmazonSESFullAccess`.
    *   Create **Access Key** (Programmatic access) and copy:
    | env.example Name | Value |
    | :--- | :--- |
    | `AWS_ACCESS_KEY_ID` | Your Access Key ID |
    | `AWS_SECRET_ACCESS_KEY` | Your Secret Access Key |
    | `AWS_REGION` | e.g., `us-east-1` |

> [!WARNING]
> **Sandbox Mode**: New SES accounts can only send to verified emails. Request production access in AWS to send to anyone.

---

## 🌍 Phase 5: Production Deployment (Vercel)

1.  **Import Project**: Log in to Vercel → **Add New... → Project** → Select your GitHub repo.
2.  **Add Environment Variables**: Copy all values from your filled-out [env.example](file:///c:/Users/alapp/Desktop/zeroheadache/env.example) into Vercel's Environment Variables section.

    | Variable | Value |
    | :--- | :--- |
    | `NEXT_PUBLIC_SUPABASE_URL` | *(from Supabase)* |
    | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | *(from Supabase)* |
    | `SUPABASE_SERVICE_ROLE_KEY` | *(from Supabase)* |
    | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | *(from Clerk)* |
    | `CLERK_SECRET_KEY` | *(from Clerk)* |
    | `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/login` |
    | `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/signup` |
    | `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | `/account` |
    | `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | `/account` |
    | `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | *(from Paddle)* |
    | `NEXT_PUBLIC_PADDLE_ENVIRONMENT` | `sandbox` |
    | `PADDLE_WEBHOOK_SECRET` | *(from Paddle)* |
    | `AWS_ACCESS_KEY_ID` | *(from AWS IAM)* |
    | `AWS_SECRET_ACCESS_KEY` | *(from AWS IAM)* |
    | `AWS_REGION` | `us-east-1` |
    | `EMAIL_FROM` | `Your Name <you@yourdomain.com>` |
    | `NEXT_PUBLIC_SITE_URL` | `https://your-project.vercel.app` |
    | `NEXT_PUBLIC_ADMIN_EMAILS` | `your-email@example.com` |

3.  **Deploy**: Click **"Deploy"**. Wait ~2 minutes. 🎉

---

## 🛠 Phase 6: Post-Launch Setup

1.  **Paddle Webhook**: Edit your Paddle notification destination to use your live Vercel URL.
2.  **Admin Access**: Sign up on your new site using the email in `NEXT_PUBLIC_ADMIN_EMAILS`, then go to `/admin`.
3.  **SES Production**: Request production access in AWS SES to send to unverified recipients.

---

## 🚑 Troubleshooting

| Problem | Fix |
| :--- | :--- |
| Database error on signup | Did you run the SQL schema in Supabase? |
| Payments not working | Use Paddle's test card numbers (sandbox mode). |
| Not an admin | Check `NEXT_PUBLIC_ADMIN_EMAILS` in Vercel and redeploy. |
| Images not loading | Ensure Supabase Storage buckets are set to **Public**. |
| Emails not sending | Verify SES identity; check `AWS_REGION` matches your SES region. |
