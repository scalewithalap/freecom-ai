# Affiliate Program

UniStack has a built-in affiliate system to let users promote your products.

## How it Works

1.  **Registration**: Users apply at `/affiliate/apply`.
2.  **Approval**: Admins approve affiliates in **Admin > Affiliates**.
3.  **Tracking**:
    - Affiliates get a unique referral link (e.g., `?ref=CODE`).
    - When a visitor lands with a `ref` code, a cookie is set (`affiliate_ref`).
    - Upon purchase, the webhook checks this cookie/metadata and credits the affiliate.
4.  **Commission**: Commissions are recorded in `affiliate_commissions`.

## Configuration

- **Commission Rate**: Currently hardcoded or set per product (check `src/lib/admin/affiliate` logic).
- **Payouts**: Manual payouts are recorded in the admin dashboard to keep track of balances.

## Admin Features

- View list of affiliates.
- Approve/Reject applications.
- Generate discount codes linked to specific affiliates.
