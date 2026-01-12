# Admin Dashboard

The Admin Dashboard is the command center for your application. It is accessible at `/admin`.

## Access Control

Access is restricted to users whose email addresses are listed in the `NEXT_PUBLIC_ADMIN_EMAILS` environment variable.
Middleware (`src/middleware.ts`) or Layout checks (`src/app/admin/layout.tsx`) enforce this security.

## Key Sections

1.  **Overview**: High-level stats (Revenue, MRR, Recent Signups).
2.  **Commerce**: Manage Products, Orders, and Customers.
3.  **Marketing**: Campaigns, Drip Sequences, and Affiliates.
4.  **Content**: Blog posts, FAQ, Testimonials.
5.  **System**: Settings, Audit Logs.
