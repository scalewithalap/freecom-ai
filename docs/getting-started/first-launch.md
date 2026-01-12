# First Launch Setup

After deploying or starting locally, follow these steps to initialize your application.

## 1. Configure Environment Variables

Rename `env.example` to `.env.local` (local) or set these in your cloud provider.

See [Environment Variables Configuration](../configuration/environment-variables.md) for a detailed explanation of each key.

## 2. Setup the Database

UniStack uses Supabase. You need to apply the database schema to create tables and security policies.

1.  Go to your Supabase Dashboard.
2.  Navigate to the **SQL Editor**.
3.  Open the file `supabase/unistack_complete_schema.sql` from this repository.
4.  Copy the content and paste it into the SQL Editor.
5.  Click **Run** to execute the script.

This will create:
- Tables: `products`, `orders`, `subscriptions`, `affiliates`, `email_campaigns`, etc.
- Row Level Security (RLS) policies.
- Triggers and Functions.

## 3. Create the First Admin Account

1.  Open your application in the browser (`http://localhost:3000` or your production URL).
2.  Sign up for a new account via Clerk (e.g., `/signup`).
3.  In your `.env.local` (or production env), add your email to the admin list:
    ```env
    NEXT_PUBLIC_ADMIN_EMAILS=your.email@example.com,another.admin@example.com
    ```
4.  Restart your server (if local) or redeploy.
5.  Visit `/admin`. You should now have access to the dashboard.

## 4. Webhooks Configuration

To receive updates from Paddle (payments) and Clerk (user updates), you must configure webhooks.

- **Clerk**: Point the webhook to `https://your-domain.com/api/webhooks/clerk`.
- **Paddle**: Point the webhook to `https://your-domain.com/api/webhooks/paddle`.

See [Payment Setup](../configuration/payment-setup.md) and [Clerk Setup](../configuration/clerk-setup.md) for details.
