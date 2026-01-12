# Email Setup (AWS SES)

UniStack uses **AWS SES** (Simple Email Service) via the `@aws-sdk/client-ses` package to send transactional and marketing emails.

## 1. AWS Configuration

1.  Login to AWS Console and go to **Amazon SES**.
2.  **Verify Identity**: Add your domain (e.g., `yourstore.com`) and verify it via DNS records (DKIM/SPF).
3.  **Sandbox Mode**: New AWS accounts are in "Sandbox Mode". You can only send emails to verified addresses. Request production access to send to anyone.

## 2. Create IAM User

1.  Go to **IAM** service.
2.  Create a user with **Programmatic Access**.
3.  Attach the policy `AmazonSESFullAccess` (or a more restrictive custom policy).
4.  Copy the **Access Key ID** and **Secret Access Key**.

## 3. Environment Variables

Add these to your `.env.local`:

```env
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1  # Region where you verified your domain
```

## 4. Sender Address

Ensure the `EMAIL_CONFIG.from` address in `src/lib/site-config.ts` matches a verified identity in SES.

```typescript
// src/lib/site-config.ts
from: "My Store <noreply@verified-domain.com>",
```

## Alternative: Resend

If you prefer [Resend](https://resend.com), you can modify `src/lib/email/index.ts` to use the Resend SDK instead of AWS SDK. The logic is abstracted in the `sendEmail` function.
