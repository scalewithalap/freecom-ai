# Error Codes

UniStack API may return the following error codes:

| Code | Meaning |
| :--- | :--- |
| `401 Unauthorized` | You are not logged in. |
| `403 Forbidden` | You do not have permission (e.g., non-admin accessing admin route). |
| `404 Not Found` | Resource (product, user, page) does not exist. |
| `429 Too Many Requests` | Rate limit exceeded (common for AI endpoints). |
| `500 Internal Server Error` | Something went wrong on the server. Check logs. |

## Application Specific Errors

- `INSUFFICIENT_CREDITS`: User tried to use an AI tool but has 0 credits.
- `SUBSCRIPTION_REQUIRED`: Feature is locked behind a paid plan.
- `ALREADY_EXISTS`: Trying to create a duplicate record (e.g., product slug).
