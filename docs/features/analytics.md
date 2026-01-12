# Analytics

The **Admin Dashboard** (`/admin/analytics`) provides key metrics for your business.

## Metrics Tracked

- **Total Revenue**: Aggregated from Order and Subscription payments.
- **MRR (Monthly Recurring Revenue)**: Calculated from active subscriptions.
- **Active Subscribers**: Count of users with `status = active`.
- **Churn Rate**: Percentage of cancellations over time.

## Charts

- **Revenue Over Time**: Line chart showing daily/monthly income.
- **User Growth**: New signups per day.

## Implementation

- Data is aggregated using Postgres views (e.g., `campaign_performance_view`) or direct Supabase queries.
- `recharts` is used for frontend visualization.
