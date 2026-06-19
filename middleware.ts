// middleware.ts
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const { pathname } = request.nextUrl;

  // Paths requiring authentication
  const isAuthPage = pathname.startsWith("/login");
  const isProtectedPath =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/clients");

  if (!token) {
    if (isProtectedPath) {
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // If user is logged in, redirect them away from login page to their respective panel
  if (isAuthPage) {
    if (token.role === "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/admin", request.url));
    } else if (token.clientSlug) {
      return NextResponse.redirect(
        new URL(`/dashboard/${token.clientSlug}`, request.url),
      );
    }
  }

  // Admin Route Protection: SUPER_ADMIN only
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (token.role !== "SUPER_ADMIN") {
      // Redirect to their own dashboard
      if (token.clientSlug) {
        return NextResponse.redirect(
          new URL(`/dashboard/${token.clientSlug}`, request.url),
        );
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Tenant Route Protection: validate clientSlug in path matches token's clientSlug
  // Paths: /dashboard/[clientSlug]/* or /api/clients/[clientSlug]/*
  const dashboardMatch = pathname.match(/^\/dashboard\/([^\/]+)/);
  const apiMatch = pathname.match(/^\/api\/clients\/([^\/]+)/);
  const clientSlugInUrl = dashboardMatch
    ? dashboardMatch[1]
    : apiMatch
      ? apiMatch[1]
      : null;

  if (clientSlugInUrl) {
    // If not super admin, they must belong to this client slug
    if (token.role !== "SUPER_ADMIN" && token.clientSlug !== clientSlugInUrl) {
      // Redirect to their own correct client dashboard
      if (token.clientSlug) {
        return NextResponse.redirect(
          new URL(`/dashboard/${token.clientSlug}`, request.url),
        );
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/admin/:path*",
    "/dashboard/:path*",
    "/api/admin/:path*",
    "/api/clients/:path*",
  ],
};
