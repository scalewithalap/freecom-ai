# Themes & Styling

UniStack uses **Tailwind CSS** and **shadcn/ui** for styling.

## Colors

The color palette is defined in `src/app/globals.css` using CSS variables.

```css
:root {
  --background: 0 0% 100%;
  --foreground: 0 0% 3.9%;
  --primary: 221.2 83.2% 53.3%; /* Blue brand color */
  /* ... */
}
```

To change your brand color, update the `--primary` variable (and its HSL values).

## Fonts

Fonts are configured in `src/lib/site-config.ts` and loaded via `src/components/providers/GoogleFontsLoader.tsx`.

See [Site Branding](../configuration/site-branding.md) for details on changing fonts.

## Dark Mode

Dark mode support is built-in. Colors for dark mode are defined in the `.dark` class block in `globals.css`.
