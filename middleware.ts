import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") || "";
  const { pathname } = request.nextUrl;
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  const proto = request.headers.get("x-forwarded-proto");

  // Force HTTPS in production to prevent cookie rejection and insecure logins
  if (!isLocal && proto === "http") {
    const httpsUrl = new URL(request.url);
    httpsUrl.protocol = "https:";
    return NextResponse.redirect(httpsUrl, 301);
  }

  const isAdminDomain =
    host.startsWith("admin.") ||
    host.startsWith("admin-localhost");

  // ==========================================
  // 1. ADMIN SUBDOMAIN LOGIC (admin.heirviewhq.com)
  // ==========================================
  if (isAdminDomain) {
    // Root path on admin domain goes straight to admin panel
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    // Client dashboard paths shouldn't be accessed on admin subdomain
    if (pathname.startsWith("/dashboard")) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    const isAuthPage = pathname.startsWith("/login");
    const isProtectedPath =
      pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

    if (!token) {
      if (isProtectedPath) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const loginUrl = new URL("/login", request.url);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    // User is logged in on admin domain
    if (token.role !== "SUPER_ADMIN") {
      return new NextResponse(
        "Access Denied: Super Admin privileges required.",
        { status: 403 }
      );
    }

    if (isAuthPage) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    return NextResponse.next();
  }

  // ==========================================
  // 2. MAIN / CLIENT DOMAIN LOGIC (heirviewhq.com)
  // ==========================================

  // Disallow direct /admin route access on the main client domain in production
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
    if (!isLocal) {
      const adminUrl = new URL(
        `https://admin.heirviewhq.com${pathname}${request.nextUrl.search}`
      );
      return NextResponse.redirect(adminUrl);
    }
  }

  const isAuthPage = pathname.startsWith("/login");
  const isProtectedPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api/clients") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin");

  if (!token) {
    if (isProtectedPath) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // If user is logged in, redirect away from login page to appropriate dashboard
  if (isAuthPage) {
    if (token.role === "SUPER_ADMIN") {
      const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
      if (isLocal) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.redirect(new URL("https://admin.heirviewhq.com/admin"));
    } else if (token.clientSlug) {
      return NextResponse.redirect(
        new URL(`/dashboard/${token.clientSlug}`, request.url)
      );
    }
  }

  // Tenant Route Protection: validate clientSlug in path matches token's clientSlug
  const dashboardMatch = pathname.match(/^\/dashboard\/([^/]+)/);
  const apiMatch = pathname.match(/^\/api\/clients\/([^/]+)/);
  const clientSlugInUrl = dashboardMatch
    ? dashboardMatch[1]
    : apiMatch
      ? apiMatch[1]
      : null;

  if (clientSlugInUrl) {
    if (token.role !== "SUPER_ADMIN" && token.clientSlug !== clientSlugInUrl) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Forbidden: Access denied to this client workspace" },
          { status: 403 },
        );
      }
      if (token.clientSlug) {
        return NextResponse.redirect(
          new URL(`/dashboard/${token.clientSlug}`, request.url)
        );
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/admin/:path*",
    "/dashboard/:path*",
    "/api/admin/:path*",
    "/api/clients/:path*",
  ],
};
