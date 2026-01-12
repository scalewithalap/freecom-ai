# Site Branding

UniStack centralizes all branding configuration in one file: `src/lib/site-config.ts`. You do not need to dig through components to change logos, names, or colors.

## Basic Identity

Edit the constants at the top of the file:

```typescript
const SITE_NAME = "UniStack";
const SITE_TAGLINE = "The Production-Ready Stack...";
const SITE_DESCRIPTION = "...";
```

## Email Configuration

Update the `EMAIL_CONFIG` object to set your support and sales emails. These are used in the footer and contact forms.

```typescript
const EMAIL_CONFIG = {
  support: `support@${DOMAIN}`,
  sales: `sales@${DOMAIN}`,
  // ...
};
```

## Social Media

Add your social links in `SOCIAL_LINKS`. Leave string empty to hide the icon from the footer.

```typescript
const SOCIAL_LINKS = {
  facebook: "https://facebook.com/yourbrand",
  x: "", // Hidden
  // ...
};
```

## Typography

UniStack uses `next/font/google`. You can change the font by updating `FONT_CONFIG`.

```typescript
const FONT_CONFIG = {
  heading: {
    name: "Host Grotesk", // Must be valid Google Font name
    // ...
  },
  body: {
    name: "Manrope",
    // ...
  },
};
```

**Note:** After changing fonts, you may need to restart the dev server for Next.js to download the new font assets.

## Assets

Place your logo and favicon files in the `/public` directory. Update the paths in the `assets` object if filenames differ.

```typescript
assets: {
  logo: `${normalizedUrl}/Logo.png`,
  // ...
},
```
