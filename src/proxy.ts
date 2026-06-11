import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_API = ["/api/auth/login", "/api/auth/google", "/api/auth/google/callback", "/api/users"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userId = request.cookies.get("userId")?.value ?? "";
  const lang = request.cookies.get("lang")?.value ?? "de";

  // Protect API routes (return 401 instead of redirect)
  if (pathname.startsWith("/api/") && !PUBLIC_API.some((p) => pathname.startsWith(p))) {
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Redirect unauthenticated users to login (pages only)
  if (!userId && pathname !== "/login" && !pathname.startsWith("/api/")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Already logged in and visiting login page → redirect to dashboard
  if (userId && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-lang", lang);
  requestHeaders.set("x-user-id", userId);
  requestHeaders.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo).*)"],
};
