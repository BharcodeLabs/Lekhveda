import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/jwt";
import { verifyPortalToken, PORTAL_COOKIE_NAME } from "@/lib/portalJwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // --- Admin console (Master Administration Panel) ---
  if (pathname.startsWith("/dashboard") || pathname === "/login") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);

    if (!session && pathname !== "/login") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session && pathname === "/login") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // --- Tenant portal (business owners + employees) ---
  if (pathname.startsWith("/portal")) {
    const isPortalLogin = pathname === "/portal/login";
    const token = request.cookies.get(PORTAL_COOKIE_NAME)?.value;
    const session = await verifyPortalToken(token);

    if (!session && !isPortalLogin) {
      return NextResponse.redirect(new URL("/portal/login", request.url));
    }
    if (session && isPortalLogin) {
      return NextResponse.redirect(new URL("/portal/dashboard", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/portal/:path*"],
};
