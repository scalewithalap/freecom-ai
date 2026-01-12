# API Overview

UniStack uses **Next.js App Router API Routes**. All endpoints are located in `src/app/api`.

## Base URL

- Local: `http://localhost:3000/api`
- Production: `https://your-domain.com/api`

## Authentication

Most API routes are protected.
- **Client-side calls**: Automatically authenticated via Clerk cookies.
- **Webhooks**: Verified using signatures (Paddle/Clerk secrets).
- **Admin routes**: Check for admin email authorization.

## Response Format

Standard JSON response:

```json
{
  "data": { ... },
  "error": null
}
```

or on error:

```json
{
  "error": "Error message"
}
```
