"use client";

import { siteConfig } from "@/lib/site-config";

/**
 * Generates Google Fonts URL from font configuration
 * This component loads fonts dynamically based on site-config.ts settings
 */
function generateGoogleFontsUrl(): string {
  const { heading, body } = siteConfig.fonts;

  // Format font name for URL (replace spaces with +)
  const formatFontName = (name: string) => name.replace(/\s+/g, "+");

  // Format weights for URL
  const formatWeights = (weights: readonly string[]) =>
    weights.map((w) => `0,${w}`).join(";") +
    ";" +
    weights.map((w) => `1,${w}`).join(";");

  const fonts: string[] = [];

  // Add heading font
  if (heading.name) {
    const headingName = formatFontName(heading.name);
    const headingWeights = formatWeights(heading.weights);
    fonts.push(`family=${headingName}:ital,wght@${headingWeights}`);
  }

  // Add body font (if different from heading)
  if (body.name && body.name !== heading.name) {
    const bodyName = formatFontName(body.name);
    const bodyWeights = formatWeights(body.weights);
    fonts.push(`family=${bodyName}:ital,wght@${bodyWeights}`);
  }

  return `https://fonts.googleapis.com/css2?${fonts.join("&")}&display=swap`;
}

/**
 * Component that loads Google Fonts dynamically based on site-config.ts
 * This should be included in the root layout's <head> section
 */
export function GoogleFontsLoader() {
  const fontsUrl = generateGoogleFontsUrl();

  return (
    <>
      {/* Preconnect to Google Fonts for faster loading */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      {/* Load the fonts */}
      <link href={fontsUrl} rel="stylesheet" />
      {/* Set CSS variables for the fonts */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            :root {
              ${siteConfig.fonts.heading.variable}: "${siteConfig.fonts.heading.name}", sans-serif;
              ${siteConfig.fonts.body.variable}: "${siteConfig.fonts.body.name}", sans-serif;
              --font-heading: "${siteConfig.fonts.heading.name}", sans-serif;
              --font-sans: "${siteConfig.fonts.body.name}", sans-serif;
            }
          `,
        }}
      />
    </>
  );
}

/**
 * Export font class names for use in layout.tsx
 */
export function getFontClasses(): string {
  // Return empty string since we're using CSS variables instead of next/font
  return "";
}
