/**
 * Request ID Utility
 *
 * Generates and propagates request IDs for distributed tracing.
 * Helps correlate logs across webhook handlers, API routes, and
 * external service calls.
 */

import { nanoid } from "nanoid";

// Header names for request ID propagation
export const REQUEST_ID_HEADER = "x-request-id";
export const CORRELATION_ID_HEADER = "x-correlation-id";

/**
 * Generate a new request ID
 * Uses nanoid for URL-safe, unique identifiers
 */
export function generateRequestId(): string {
  return nanoid(16);
}

/**
 * Extract request ID from headers or generate a new one
 */
export function getOrCreateRequestId(request: Request): string {
  // Check for existing request ID (from upstream proxy/gateway)
  const existingId =
    request.headers.get(REQUEST_ID_HEADER) ||
    request.headers.get(CORRELATION_ID_HEADER);

  if (existingId && typeof existingId === "string" && existingId.length > 0) {
    return existingId;
  }

  return generateRequestId();
}

/**
 * Create headers with request ID for outgoing requests
 */
export function createTracingHeaders(
  requestId: string,
  additionalHeaders?: HeadersInit
): Headers {
  const headers = new Headers(additionalHeaders);
  headers.set(REQUEST_ID_HEADER, requestId);
  return headers;
}

/**
 * Logger that includes request ID in all log messages
 */
export function createRequestLogger(requestId: string, prefix?: string) {
  const logPrefix = prefix ? `[${prefix}] ` : "";

  return {
    info: (message: string, data?: Record<string, unknown>) => {
      console.log(`${logPrefix}[${requestId}] ${message}`, data ?? "");
    },
    warn: (message: string, data?: Record<string, unknown>) => {
      console.warn(`${logPrefix}[${requestId}] ${message}`, data ?? "");
    },
    error: (message: string, error?: unknown) => {
      console.error(
        `${logPrefix}[${requestId}] ${message}`,
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : (error ?? "")
      );
    },
    debug: (message: string, data?: Record<string, unknown>) => {
      if (process.env.NODE_ENV === "development") {
        console.log(
          `${logPrefix}[${requestId}] [DEBUG] ${message}`,
          data ?? ""
        );
      }
    },
  };
}

/**
 * Add request ID to response headers
 */
export function addRequestIdToResponse(
  response: Response,
  requestId: string
): Response {
  const headers = new Headers(response.headers);
  headers.set(REQUEST_ID_HEADER, requestId);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * HOF to wrap API handlers with request ID tracking
 */
export function withRequestId<T>(
  handler: (
    request: Request,
    requestId: string,
    logger: ReturnType<typeof createRequestLogger>
  ) => Promise<T>
) {
  return async (request: Request): Promise<T> => {
    const requestId = getOrCreateRequestId(request);
    const logger = createRequestLogger(requestId);

    return handler(request, requestId, logger);
  };
}
