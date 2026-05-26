import { AUTH_COOKIE_NAME } from "@repo/trpc/client/auth";
import { NextRequest, NextResponse } from "next/server";

const AUTH_ROUTES = ["/login", "/signup", "/verify-email"];
const PROTECTED_PREFIXES = ["/dashboard", "/workspaces", "/forms", "/settings"];

function isExactRoute(pathname: string, routes: string[]) {
  return routes.includes(pathname);
}

function startsWithSegment(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAuthenticated = Boolean(request.cookies.get(AUTH_COOKIE_NAME)?.value);

  if (!isAuthenticated && startsWithSegment(pathname, PROTECTED_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && isExactRoute(pathname, AUTH_ROUTES)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|trpc|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
