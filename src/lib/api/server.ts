import { API_BASE_URL, API_TIMEOUT_MS, ApiError } from "@/lib/api/config";
import { getApiToken } from "@/lib/api/token";

/**
 * Server-side client for the Laravel API.
 *
 * Used by server components and route handlers. Every call is made with the
 * current user's Sanctum token when there is one, so Laravel can apply its own
 * authorisation rules — the client never decides what the user may see.
 */

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Skip attaching the session token (public endpoints). */
  anonymous?: boolean;
}

export async function apiServer<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, anonymous, headers, ...rest } = options;

  const token = anonymous ? null : await getApiToken();

  const finalHeaders = new Headers(headers as HeadersInit | undefined);
  finalHeaders.set("Accept", "application/json");

  let payload: BodyInit | undefined;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: payload,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    throw new ApiError(
      error instanceof Error && error.name === "AbortError"
        ? "Le service est momentanément indisponible."
        : "Impossible de joindre le service.",
      503,
    );
  } finally {
    clearTimeout(timeout);
  }

  const text = await response.text();
  const data = text ? safeJson(text) : null;

  if (!response.ok) {
    throw new ApiError(messageFrom(data, response.status), response.status, data);
  }

  return data as T;
}

/** Like `apiServer`, but resolves to `fallback` instead of throwing. */
export async function apiServerOr<T>(path: string, fallback: T, options: ApiRequestOptions = {}): Promise<T> {
  try {
    return await apiServer<T>(path, options);
  } catch (error) {
    console.error(`[API] GET ${path} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function messageFrom(data: unknown, status: number): string {
  if (data && typeof data === "object") {
    const candidate = data as { message?: unknown; error?: unknown };

    if (typeof candidate.message === "string" && candidate.message.trim() !== "") {
      return candidate.message;
    }

    if (typeof candidate.error === "string") {
      return candidate.error;
    }
  }

  return status === 401
    ? "Session expirée, veuillez vous reconnecter."
    : status === 403
      ? "Action non autorisée."
      : status === 404
        ? "Ressource introuvable."
        : "Une erreur est survenue.";
}
