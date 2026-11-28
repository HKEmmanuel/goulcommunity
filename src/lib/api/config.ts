/**
 * Single source of truth for API configuration.
 *
 * The Next.js application is a client of the Laravel API: it never talks to the
 * database directly. Both the server (RSC, route handlers) and, later, a mobile
 * client consume the same endpoints.
 */

export const API_BASE_URL =
  process.env.API_BASE_URL?.replace(/\/+$/, "") ?? "http://127.0.0.1:8010/api/v1";

/** Timeout for server-side calls, so a dead API degrades gracefully. */
export const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS ?? 10_000);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
