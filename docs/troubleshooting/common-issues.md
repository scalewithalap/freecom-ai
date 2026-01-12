# Common Issues

## 1. "Database Error" or "Table not found"
**Cause**: You skipped running the SQL schema.
**Fix**: Go to [First Launch](../getting-started/first-launch.md) and run the `unistack_complete_schema.sql` in Supabase.

## 2. Payments not working
**Cause**: Wrong Paddle environment or missing client token.
**Fix**:
- Ensure `NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox` (for dev).
- Check `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` in `.env.local`.

## 3. Emails not sending
**Cause**: AWS SES Sandbox limitation.
**Fix**: You can only send to *verified* email addresses until you request production access in AWS Console. Verify your own email to test.

## 4. Admin Access Denied
**Cause**: Your email is not in the admin list.
**Fix**: Add your email to `NEXT_PUBLIC_ADMIN_EMAILS` in `.env.local` and restart the server.
