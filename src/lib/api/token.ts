import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";

/**
 * Reads the Sanctum token kept inside the encrypted NextAuth session cookie.
 *
 * Server components and route handlers call this to authenticate against the
 * Laravel API. The token never reaches client-side JavaScript.
 *
 * Note: `getToken()` reads the raw `cookie` header from `req`, not a parsed
 * cookie store, so the header is rebuilt from `cookies()`.
 */

const COOKIE_NAMES = ["authjs.session-token", "__Secure-authjs.session-token"];

export async function getApiToken(): Promise<string | null> {
  const store = await cookies();
  const cookieHeader = store.toString();

  if (!cookieHeader) return null;

  for (const cookieName of COOKIE_NAMES) {
    if (!store.get(cookieName)) continue;

    try {
      const token = await getToken({
        req: { headers: { cookie: cookieHeader } } as never,
        salt: cookieName,
        cookieName,
        secret: process.env.AUTH_SECRET,
      });

      const apiToken = (token as { apiToken?: unknown } | null)?.apiToken;

      if (typeof apiToken === "string" && apiToken.length > 0) {
        return apiToken;
      }
    } catch {
      // Corrupted/undecryptable cookie: treat the visitor as anonymous.
      continue;
    }
  }

  return null;
}
