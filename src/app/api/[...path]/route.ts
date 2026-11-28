import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Backend-for-frontend proxy.
 *
 * The browser keeps calling the same `/api/*` paths as before, but every call is
 * now executed by the Laravel API with the Sanctum token stored server-side. The
 * token is never sent to the browser, and the client cannot choose which user it
 * acts as. This route is only a transport: validation, authorisation and
 * business rules all live in Laravel.
 */

export const dynamic = "force-dynamic";

async function handler(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return forwardToApi(request, path);
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const PUT = handler;
export const DELETE = handler;
