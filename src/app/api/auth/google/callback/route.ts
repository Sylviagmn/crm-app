export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { signSession, SESSION_COOKIE, sessionCookieOptions, langCookieOptions } from "@/lib/session";
import { OAUTH_STATE_COOKIE } from "../route";

export async function GET(req: Request) {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const state = searchParams.get("state");

  if (error || !code) {
    return NextResponse.redirect(`${base}/login?error=access_denied`);
  }

  // CSRF: the state must match the one we set when starting the flow.
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  if (!state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${base}/login?error=state_mismatch`);
  }

  const redirectUri = `${base}/api/auth/google/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      code,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const tokens = await tokenRes.json();
  if (tokens.error) {
    return NextResponse.redirect(`${base}/login?error=token_error`);
  }

  const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const g = await userInfoRes.json();

  if (!g.email) {
    return NextResponse.redirect(`${base}/login?error=no_email`);
  }

  // Only trust a Google-verified email. Without this, an attacker controlling an
  // unverified-email Google account could be auto-linked to an existing user.
  if (g.verified_email === false) {
    return NextResponse.redirect(`${base}/login?error=email_unverified`);
  }

  // Find by googleId first, then fall back to email.
  let user = await prisma.user.findFirst({ where: { googleId: g.id } })
    ?? await prisma.user.findFirst({ where: { email: { equals: g.email, mode: "insensitive" } } });

  if (user) {
    // Update picture and link googleId on every login.
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        picture: g.picture ?? user.picture,
        googleId: user.googleId ?? g.id,
      },
    });
  } else {
    const name: string = g.name ?? g.email.split("@")[0];
    const initials = name.split(" ").map((w: string) => w[0]?.toUpperCase() ?? "").slice(0, 2).join("");
    const colors = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4", "#EC4899"];
    // New account gets its own organization, owned by the user.
    user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name, email: g.email, googleId: g.id,
          picture: g.picture ?? null,
          language: "de", initials,
          color: colors[Math.floor(Math.random() * colors.length)],
        },
      });
      const org = await tx.organization.create({ data: { name: `${name}'s Organization` } });
      await tx.membership.create({ data: { userId: u.id, orgId: org.id, role: "OWNER" } });
      return u;
    });
  }

  const res = NextResponse.redirect(new URL("/", base));
  res.cookies.set(SESSION_COOKIE, await signSession(user.id), sessionCookieOptions());
  res.cookies.set("lang", user.language, langCookieOptions());
  res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
