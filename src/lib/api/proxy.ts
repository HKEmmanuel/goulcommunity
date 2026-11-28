import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";
import { getApiToken } from "@/lib/api/token";

/**
 * Forwards a browser request to the Laravel API on behalf of the signed-in user.
 *
 * Shared by the catch-all proxy and the explicit `/api/auth/register` route
 * (which would otherwise be captured by the NextAuth handler).
 */

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  "content-encoding",
]);

export async function forwardToApi(request: NextRequest, segments: string[]): Promise<NextResponse> {
  // Path compatibility with the legacy client.
  const path = [...segments];
  if (path[0] === "upload") path[0] = "uploads";

  const target = `${API_BASE_URL}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  headers.set("accept", "application/json");

  const token = await getApiToken();
  if (token) headers.set("authorization", `Bearer ${token}`);

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
    cache: "no-store",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream: Response;

  try {
    upstream = await fetch(target, init);
  } catch {
    return NextResponse.json(
      { message: "Le service est momentanément indisponible.", error: "Service Unavailable" },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  return new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}
