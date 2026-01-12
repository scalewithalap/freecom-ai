# Order Management

View and manage customer orders in **Admin > Orders**.

## Order List

- Displays all transactions from Paddle.
- **Status**: `completed`, `pending`, `refunded`.
- **Search**: Filter by customer email or order ID.

## Order Details

Clicking an order reveals:
- Customer information.
- Products purchased.
- Transaction ID (Paddle reference).
- Date and total amount.

## Refunds

Refunds are currently handled directly in the **Paddle Dashboard**. The status will sync back to UniStack via webhook if configured correctly.
