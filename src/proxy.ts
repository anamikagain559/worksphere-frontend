import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/org", "/workspaces", "/my-profile", "/change-password"];
const AUTH_ROUTES = ["/login", "/register"];

/**
 * Multi-Tenant Edge Middleware / Proxy (matching Travel Buddy's src/proxy.ts pattern).
 * - Resolves tenant slug from dynamic /org/[tenantSlug] path or subdomain.
 * - Enforces authentication cookies on protected workspace routes.
 * - Propagates X-Tenant-Slug header downstream for Server Components.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get("accessToken")?.value;

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthPage = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  if (isProtected && !accessToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && accessToken) {
    return NextResponse.redirect(new URL("/workspaces", request.url));
  }

  const response = NextResponse.next();

  // Extract tenant slug from /org/[tenantSlug]/... or custom subdomain (e.g. acme.worksphere.app)
  const orgMatch = pathname.match(/^\/org\/([^/]+)/);
  if (orgMatch?.[1]) {
    response.headers.set("x-tenant-slug", orgMatch[1]);
  } else {
    const host = request.headers.get("host")?.split(":")[0] || "";
    const parts = host.split(".");
    const isSubdomain =
      (parts.length >= 3 && parts[0] !== "www") ||
      (parts.length === 2 && parts[1] === "localhost" && parts[0] !== "www");
    if (isSubdomain && parts[0]) {
      response.headers.set("x-tenant-slug", parts[0]);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/org/:path*",
    "/workspaces/:path*",
    "/my-profile/:path*",
    "/change-password/:path*",
    "/login",
    "/register",
  ],
};
