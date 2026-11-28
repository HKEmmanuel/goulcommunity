import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js 16: `middleware` est déprécié → renommé en `proxy`
// NextAuth v5 : auth() est utilisé comme wrapper de proxy
export const proxy = auth((req: NextRequest & { auth: any }) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  // Routes protégées
  const protectedPaths = ["/dashboard", "/gestion", "/admin"];
  const authPaths = ["/auth/connexion", "/auth/inscription"];

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  const isAuthPath = authPaths.some((p) => pathname.startsWith(p));

  if (isProtected && !isLoggedIn) {
    const redirectUrl = new URL("/auth/connexion", req.nextUrl.origin);
    redirectUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (isAuthPath && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  // Vérification admin
  if (pathname.startsWith("/admin") && isLoggedIn) {
    const userRole = req.auth?.user?.systemRole;
    if (userRole !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|public).*)"],
};
