# Authentication Setup (Clerk)

UniStack uses **Clerk** for user management, authentication, and security.

## 1. Create Clerk Application

1.  Go to [dashboard.clerk.com](https://dashboard.clerk.com).
2.  Create a new application.
3.  Select authentication methods (Email, Google, GitHub, etc.).

## 2. API Keys

Navigate to **API Keys** in the Clerk dashboard and copy:
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

Paste these into your `.env.local`.

## 3. Path Configuration

Ensure your paths in `.env.local` match your Clerk configuration and Next.js app structure:

```env
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/signup
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/account
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/account
```

## 4. Webhooks (User Sync)

UniStack needs to sync Clerk users to the Supabase `users` table/affiliates.

1.  Go to **Webhooks** in Clerk.
2.  Add Endpoint: `https://your-domain.com/api/webhooks/clerk`.
3.  **Events**: Check `user.created`, `user.updated`, `user.deleted`.
4.  Copy the **Signing Secret** (this is usually verified in the code using `svix` package, ensure you have the logic implemented if checking signature).
    *   *Note: Current codebase implementation may verify signature manually or trust source. Check `src/app/api/webhooks/clerk` logic.*

## Customization

You can customize the look of the login/signup pages in the Clerk Dashboard under **Customization**.
