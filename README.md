This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

1. Act as a Senior Full Stack Engineer to debug and refactor the Search/Filter algorithm, specifically addressing logic gaps where query parameters are failing to constrict the result set. Please implement the following fixes and audit the system for similar anomalies: 1. Fix Rating Filter Logic: The "Rating" filter is currently failing to apply the correct conditional clause (likely a gte or "greater than/equal to" operator issue). Selecting "5+ Stars" currently returns the entire un-filtered dataset; investigate the Supabase query construction to ensure strict filtering applies to both individual Products and Bundles, ensuring zero data leakage. 2. Fix Bundle Content Filtering (Format): The "Format" filter (e.g., "Video Course") is correctly filtering standalone products but incorrectly returning all Bundles as "false positives." Refactor the query to perform a relational check on Bundles: a Bundle should only appear in the results if it contains at least one item matching the selected format. You must implement a "deep check" on the bundle_items relation to ensure the bundle content aligns with the user's filter.

After resolving these specific tickets, perform a comprehensive heuristic audit of all other search facets (such as Price Range sliders, Category multi-selects, and Release Date sorting) to identify and fix any other edge cases where filters are being ignored or where Bundles are bypassing the filtering logic.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
