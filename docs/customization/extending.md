# Extending UniStack

## Adding a New Page

1.  Create a folder in `src/app`, e.g., `src/app/new-feature`.
2.  Add `page.tsx` for the UI.
3.  Add `layout.tsx` (optional) for wrapping content.

## Database Changes

1.  Create a migration SQL file in `supabase/migrations` (or keep a local record).
2.  Run the SQL in Supabase Dashboard.
3.  Update TypeScript types:
    - You can generate types from Supabase or manually update `src/lib/supabase/database.types.ts`.

## Adding an API Route

1.  Create `route.ts` in `src/app/api/your-endpoint`.
2.  Export `GET`, `POST`, etc.

```typescript
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Hello" });
}
```
