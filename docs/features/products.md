# Product Management

UniStack allows you to sell digital products, bundles, and credit packs.

## Managing Products

Navigate to **Admin > Products** to manage your inventory.

### Creating a Product

1.  Click **"New Product"**.
2.  **Basic Info**: Name, description, and "Paddle Price ID" (from your Paddle dashboard).
3.  **Pricing**: Display price (for UI only - actual charge depends on Paddle ID).
4.  **Files**: Upload digital assets securely. These are stored in Supabase Storage.
5.  **Status**: Set to `Active` to make it visible in the shop.

## Bundles

Bundles allow you to group multiple products together.

1.  Navigate to **Admin > Bundles**.
2.  Select existing products to include.
3.  Assign a unique Paddle Price ID for the bundle (if selling as a single SKU).

## Credit Packs

For AI features, you can sell "Credit Packs".

1.  These are managed under **Admin > Subscriptions > Credit Packs**.
2.  Assign a credit amount (e.g., 500 credits) to a Price ID.
3.  When a user purchases this pack, their credit balance in `credits` table is updated automatically via webhook.
