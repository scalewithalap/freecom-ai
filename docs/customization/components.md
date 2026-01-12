# Components

UniStack relies on a set of reusable UI components located in `src/components/ui`.

## Source

These components are based on [shadcn/ui](https://ui.shadcn.com).

## Common Components

- **Button**: `src/components/ui/button.tsx`
- **Input**: `src/components/ui/input.tsx`
- **Card**: `src/components/ui/card.tsx`
- **Dialog**: `src/components/ui/dialog.tsx`

## Usage

Import them directly in your pages:

```tsx
import { Button } from "@/components/ui/button";

export default function MyPage() {
  return <Button>Click Me</Button>;
}
```

## Adding More

To add more components from shadcn, use the CLI (if configured) or manually copy the code from the shadcn documentation into `src/components/ui`.
