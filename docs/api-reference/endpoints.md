# API Endpoints

## Products

- `GET /api/products`: List active products.
- `GET /api/products/[slug]`: Get product details.

## Checkout

- `POST /api/checkout`: Initialize a checkout session (returns Paddle transaction info).

## User / Account

- `GET /api/user/purchases`: List user's purchased items.
- `GET /api/subscription/status`: Get current subscription status.
- `POST /api/subscription/pause`: Pause subscription.
- `POST /api/subscription/resume`: Resume subscription.

## AI

- `POST /api/ai/chat`: Send message to Gemini chat.
- `POST /api/ai/generate`: Generic generation endpoint for tools.

## Webhooks

- `POST /api/webhooks/paddle`: Paddle event listener.
- `POST /api/webhooks/clerk`: Clerk user sync.

## Admin (Protected)

- `GET /api/admin/stats`: Dashboard statistics.
- `POST /api/admin/products`: Create product.
- `POST /api/admin/campaigns`: Create email campaign.
