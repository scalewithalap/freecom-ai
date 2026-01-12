# Subscriptions

UniStack supports recurring billing via Paddle.

## Configuration

1.  **Create Plans in Paddle**: Set up monthly/yearly billing frequencies.
2.  **Sync to Admin**: Go to **Admin > Subscriptions > Plans**.
3.  **Add Plan**:
    - **Name**: "Pro Plan"
    - **Paddle Price ID**: The ID from Paddle.
    - **Features**: List features to display on the pricing page.
    - **Monthly/Yearly**: Toggle the billing interval.

## User Experience

- Users can view plans at `/pricing`.
- Subscription status (`active`, `past_due`, `canceled`) is synced to the database via webhooks.
- Access to premium features is gated by checking the user's subscription status in the database.

## Pause/Resume

Users can manage their subscription in `/account/billing`.
- The API at `/api/subscription/pause` talks to Paddle to pause billing.
- `resume` endpoint reactivates it.
