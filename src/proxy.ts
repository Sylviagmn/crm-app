import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Endpoints reachable without a session.
const PUBLIC_API = [
  "/api/auth/login",
  "/api/auth/google",
  "/api/auth/google/callback",
];

function isPublicApi(pathname: string, method: string): boolean {
  if (PUBLIC_API.some((p) => pathname.startsWith(p))) return true;
  // Account self-signup: creating a user is allowed unauthenticated, but
  // LISTING users (GET) now requires a session.
  if (pathname === "/api/users" && method === "POST") return true;
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const userId = await verifySession(token);
  const lang = request.cookies.get("lang")?.value ?? "de";

  // Protect API routes (return 401 instead of redirect).
  if (pathname.startsWith("/api/") && !isPublicApi(pathname, request.method)) {
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Redirect unauthenticated users to login (pages only).
  if (!userId && pathname !== "/login" && !pathname.startsWith("/api/")) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    // Clear a present-but-invalid session cookie so it stops being re-sent.
    if (token) res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }

  // Already logged in and visiting login page → redirect to dashboard.
  if (userId && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-lang", lang);
  requestHeaders.set("x-user-id", userId ?? "");
  requestHeaders.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo).*)"],
};
