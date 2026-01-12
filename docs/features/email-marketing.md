# Email Marketing

UniStack includes a complete email marketing suite powered by AWS SES.

## Campaigns

Located in **Admin > Campaigns**.

- **Broadcasts**: Send one-off emails to all users or specific segments.
- **Rich Text Editor**: Use the visual editor to craft emails.
- **Variants**: Support for A/B testing (create variants of subject lines or content).

## Drip Sequences

Located in **Admin > Drip Campaigns**.

- Create automated sequences (e.g., Welcome Series).
- **Triggers**: Sign up, Purchase, etc.
- **Delays**: "Wait 2 days", then send Email 2.

## Technical Details

- **Sending**: Handled by `src/lib/email/index.ts`.
- **Templates**: React Email templates are located in `src/lib/email/templates`.
- **Cron Jobs**: If using scheduled sends, ensure the cron API is called periodically (e.g., via Vercel Cron or GitHub Actions).
