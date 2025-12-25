/**
 * API Validation Utilities
 *
 * Helper functions for validating and sanitizing API inputs
 * to prevent abuse and ensure data integrity.
 */

/**
 * Validate and bound a pagination limit parameter
 * @param value - The raw limit value from query params
 * @param defaultLimit - Default limit if not provided
 * @param maxLimit - Maximum allowed limit
 * @returns Bounded limit value
 */
export function validateLimit(
  value: string | null | undefined,
  defaultLimit: number = 20,
  maxLimit: number = 100
): number {
  if (!value) return defaultLimit;

  const parsed = parseInt(value, 10);

  // Handle NaN or negative values
  if (isNaN(parsed) || parsed < 1) {
    return defaultLimit;
  }

  // Enforce maximum limit to prevent abuse
  return Math.min(parsed, maxLimit);
}

/**
 * Validate and bound a page number parameter
 * @param value - The raw page value from query params
 * @returns Page number (minimum 1)
 */
export function validatePage(value: string | null | undefined): number {
  if (!value) return 1;

  const parsed = parseInt(value, 10);

  // Handle NaN or values less than 1
  if (isNaN(parsed) || parsed < 1) {
    return 1;
  }

  // Reasonable maximum page to prevent abuse
  return Math.min(parsed, 10000);
}

/**
 * Validate and bound an offset parameter
 * @param value - The raw offset value from query params
 * @param maxOffset - Maximum allowed offset
 * @returns Bounded offset value
 */
export function validateOffset(
  value: string | null | undefined,
  maxOffset: number = 100000
): number {
  if (!value) return 0;

  const parsed = parseInt(value, 10);

  if (isNaN(parsed) || parsed < 0) {
    return 0;
  }

  return Math.min(parsed, maxOffset);
}

/**
 * Calculate offset from page and limit
 */
export function calculateOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

/**
 * Validate sort direction
 */
export function validateSortOrder(
  value: string | null | undefined,
  defaultOrder: "asc" | "desc" = "desc"
): "asc" | "desc" {
  if (!value) return defaultOrder;
  const lower = value.toLowerCase();
  return lower === "asc" || lower === "desc" ? lower : defaultOrder;
}

/**
 * Validate and sanitize a UUID
 * Supports UUID versions 1-8 (including modern v6, v7, v8)
 */
export function isValidUUID(value: string | null | undefined): boolean {
  if (!value) return false;
  // Supports UUID v1-v8: the version nibble can be 1-8, variant bits 8-b
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

/**
 * Validate slug format
 */
export function isValidSlug(value: string | null | undefined): boolean {
  if (!value) return false;
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  return slugRegex.test(value) && value.length <= 200;
}

/**
 * Validate email format
 * Uses a more thorough regex that validates:
 * - Local part: alphanumeric with dots, hyphens, underscores, plus signs
 * - Domain: proper domain structure with at least one dot
 * - TLD: at least 2 characters
 */
export function isValidEmail(value: string | null | undefined): boolean {
  if (!value) return false;
  // More thorough email validation
  // - Local part allows: letters, numbers, dots, hyphens, underscores, plus
  // - Domain must have at least one dot
  // - TLD must be 2+ chars
  const emailRegex =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
  return emailRegex.test(value) && value.length <= 255;
}

/**
 * Validate price value (positive number with max 2 decimal places)
 */
export function validatePrice(
  value: string | null | undefined,
  maxPrice: number = 99999.99
): number | null {
  if (!value) return null;

  const parsed = parseFloat(value);

  if (isNaN(parsed) || parsed < 0) {
    return null;
  }

  // Round to 2 decimal places and enforce max
  return Math.min(Math.round(parsed * 100) / 100, maxPrice);
}

/**
 * Validate days parameter for analytics
 */
export function validateDays(
  value: string | null | undefined,
  defaultDays: number = 7,
  maxDays: number = 365
): number {
  if (!value) return defaultDays;

  const parsed = parseInt(value, 10);

  if (isNaN(parsed) || parsed < 1) {
    return defaultDays;
  }

  return Math.min(parsed, maxDays);
}

/**
 * Sanitize search query
 * Removes dangerous characters while preserving valid search terms
 */
export function sanitizeSearchQuery(query: string | null | undefined): string {
  if (!query) return "";

  return query
    .trim()
    .substring(0, 200) // Limit length
    .replace(/[<>{}[\]\\]/g, "") // Remove potentially dangerous chars
    .replace(/\s+/g, " "); // Normalize whitespace
}

/**
 * Validate array of IDs (comma-separated)
 */
export function validateIdList(
  value: string | null | undefined,
  maxIds: number = 50
): string[] {
  if (!value) return [];

  return value
    .split(",")
    .map((id) => id.trim())
    .filter((id) => isValidUUID(id))
    .slice(0, maxIds);
}
