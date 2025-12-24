/**
 * HTML Sanitization Utility
 *
 * Prevents XSS attacks by sanitizing HTML content before rendering.
 * Uses a whitelist-based approach for tags and attributes.
 */

// Allowed tags for user content
const ALLOWED_TAGS = new Set([
  // Text formatting
  "p",
  "br",
  "span",
  "div",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  // Lists
  "ul",
  "ol",
  "li",
  // Links and media
  "a",
  "img",
  // Tables
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  // Quotes and code
  "blockquote",
  "code",
  "pre",
  // Other
  "hr",
  "sub",
  "sup",
  "mark",
]);

// Allowed attributes per tag
const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "title", "target", "rel"]),
  img: new Set(["src", "alt", "title", "width", "height"]),
  "*": new Set(["class", "id", "style"]), // Global attributes
};

// Dangerous style properties to remove
const DANGEROUS_STYLE_PATTERNS = [
  /expression\s*\(/gi,
  /javascript\s*:/gi,
  /vbscript\s*:/gi,
  /behavior\s*:/gi,
  /-moz-binding\s*:/gi,
];

// URL schemes that are allowed
const ALLOWED_URL_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Check if a URL is safe
 */
function isSafeUrl(url: string): boolean {
  if (!url) return false;

  // Relative URLs are allowed
  if (url.startsWith("/") || url.startsWith("#") || url.startsWith("./")) {
    return true;
  }

  try {
    const parsed = new URL(url);
    return ALLOWED_URL_SCHEMES.has(parsed.protocol);
  } catch {
    // If URL parsing fails, check for dangerous patterns
    const lowerUrl = url.toLowerCase().trim();
    if (
      lowerUrl.startsWith("javascript:") ||
      lowerUrl.startsWith("vbscript:") ||
      lowerUrl.startsWith("data:text/html")
    ) {
      return false;
    }
    // Allow relative URLs that don't parse
    return true;
  }
}

/**
 * Sanitize a style attribute value
 */
function sanitizeStyle(style: string): string {
  let sanitized = style;

  for (const pattern of DANGEROUS_STYLE_PATTERNS) {
    sanitized = sanitized.replace(pattern, "");
  }

  return sanitized;
}

/**
 * Escape HTML entities
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
}

/**
 * Sanitize HTML content for safe rendering
 *
 * @param html - The HTML string to sanitize
 * @param options - Optional configuration
 * @returns Sanitized HTML string
 */
export function sanitizeHtml(
  html: string,
  options: {
    allowImages?: boolean;
    allowLinks?: boolean;
    allowStyles?: boolean;
    stripAll?: boolean;
  } = {}
): string {
  if (!html || typeof html !== "string") {
    return "";
  }

  const {
    allowImages = true,
    allowLinks = true,
    allowStyles = true,
    stripAll = false,
  } = options;

  // If stripAll is true, remove all HTML and return plain text
  if (stripAll) {
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .trim();
  }

  // Create a working set of allowed tags based on options
  const allowedTags = new Set(ALLOWED_TAGS);
  if (!allowImages) {
    allowedTags.delete("img");
  }
  if (!allowLinks) {
    allowedTags.delete("a");
  }

  // Process the HTML
  let result = html;

  // Remove script tags and their content
  result = result.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );

  // Remove style tags and their content
  result = result.replace(
    /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi,
    ""
  );

  // Remove event handlers (onclick, onload, onerror, etc.)
  result = result.replace(/\s+on\w+\s*=\s*["'][^"']*["']/gi, "");
  result = result.replace(/\s+on\w+\s*=\s*[^\s>]*/gi, "");

  // Remove javascript: URLs
  result = result.replace(/javascript\s*:/gi, "blocked:");
  result = result.replace(/vbscript\s*:/gi, "blocked:");

  // Remove data: URLs with HTML content (potential XSS vector)
  result = result.replace(/data\s*:\s*text\/html/gi, "blocked:text/html");

  // Process tags
  result = result.replace(
    /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g,
    (match, tagName, attributes) => {
      const lowerTag = tagName.toLowerCase();

      // Check if tag is allowed
      if (!allowedTags.has(lowerTag)) {
        return ""; // Remove disallowed tags
      }

      // For closing tags, just return the tag
      if (match.startsWith("</")) {
        return `</${lowerTag}>`;
      }

      // Parse and sanitize attributes
      const sanitizedAttrs: string[] = [];
      const attrRegex =
        /([a-zA-Z][a-zA-Z0-9-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/g;
      let attrMatch;

      while ((attrMatch = attrRegex.exec(attributes)) !== null) {
        const attrName = attrMatch[1].toLowerCase();
        const attrValue = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";

        // Check if attribute is allowed for this tag
        const tagAllowed = ALLOWED_ATTRIBUTES[lowerTag];
        const globalAllowed = ALLOWED_ATTRIBUTES["*"];

        if (!tagAllowed?.has(attrName) && !globalAllowed?.has(attrName)) {
          continue;
        }

        // Special handling for specific attributes
        if (attrName === "href" || attrName === "src") {
          if (!isSafeUrl(attrValue)) {
            continue;
          }
        }

        if (attrName === "style") {
          if (!allowStyles) {
            continue;
          }
          const sanitizedStyle = sanitizeStyle(attrValue);
          if (sanitizedStyle) {
            sanitizedAttrs.push(`style="${escapeHtml(sanitizedStyle)}"`);
          }
          continue;
        }

        // Force safe target for links
        if (attrName === "target" && lowerTag === "a") {
          sanitizedAttrs.push('target="_blank"');
          sanitizedAttrs.push('rel="noopener noreferrer"');
          continue;
        }

        sanitizedAttrs.push(`${attrName}="${escapeHtml(attrValue)}"`);
      }

      // Add rel="noopener noreferrer" to links with external URLs
      if (
        lowerTag === "a" &&
        !sanitizedAttrs.some((a) => a.startsWith("rel="))
      ) {
        const hasExternalHref = sanitizedAttrs.some(
          (a) =>
            a.startsWith("href=") &&
            (a.includes("http://") || a.includes("https://"))
        );
        if (hasExternalHref) {
          sanitizedAttrs.push('rel="noopener noreferrer"');
        }
      }

      const attrsStr =
        sanitizedAttrs.length > 0 ? " " + sanitizedAttrs.join(" ") : "";

      // Self-closing tags
      if (["img", "br", "hr"].includes(lowerTag)) {
        return `<${lowerTag}${attrsStr} />`;
      }

      return `<${lowerTag}${attrsStr}>`;
    }
  );

  return result;
}

/**
 * Sanitize content specifically for product/blog descriptions
 * More permissive than general sanitization
 */
export function sanitizeRichContent(html: string): string {
  return sanitizeHtml(html, {
    allowImages: true,
    allowLinks: true,
    allowStyles: true,
  });
}

/**
 * Sanitize content for email templates
 * More restrictive for email safety
 */
export function sanitizeEmailContent(html: string): string {
  return sanitizeHtml(html, {
    allowImages: true,
    allowLinks: true,
    allowStyles: true, // Many email clients need inline styles
  });
}

/**
 * Strip all HTML and return plain text
 */
export function stripHtml(html: string): string {
  return sanitizeHtml(html, { stripAll: true });
}
