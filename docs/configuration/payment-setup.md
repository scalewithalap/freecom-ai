# Payment Setup (Paddle)

UniStack uses **Paddle** as the Merchant of Record for payments and subscriptions.

## 1. Create a Paddle Account

1.  Sign up at [paddle.com](https://paddle.com).
2.  Create a **Sandbox** account for testing.

## 2. Get API Keys

1.  Go to **Developer Tools > Authentication**.
2.  Generate a **Client Token** (Public). Set this as `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`.
3.  Generate an **API Key** (Private). Not currently used by the client-side provider but useful for backend scripts if needed.

## 3. Configure Webhooks

Webhooks are critical for handling subscription updates, cancellations, and successful payments.

1.  Go to **Developer Tools > Notifications**.
2.  Create a new notification destination.
3.  **URL**: `https://your-domain.com/api/webhooks/paddle` (Use ngrok for local dev).
4.  **Events**: Select all events related to:
    - `transaction.completed`
    - `subscription.created`
    - `subscription.updated`
    - `subscription.canceled`
    - `subscription.past_due`
5.  Copy the **Secret Key** and set it as `PADDLE_WEBHOOK_SECRET` in your env file.

## 4. Product Setup

UniStack links Paddle products to your database via `paddle_price_id`.

1.  Create a product/subscription in Paddle.
2.  Copy the **Price ID** (starts with `pri_`).
3.  When creating a product in the UniStack Admin Dashboard, paste this ID into the "Paddle Price ID" field.

## Troubleshooting

- **Sandbox Mode**: Ensure `NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox` is set in development.
- **Webhook Failures**: Check the "Alerts" tab in Paddle dashboard. Ensure your server is publicly accessible (use ngrok locally).
