export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { getAuthUserId } from "@/lib/auth";
import { str, email as parseEmail, ValidationError } from "@/lib/validate";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  // A user may only edit their own profile.
  const authId = await getAuthUserId();
  if (!authId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (authId !== id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json().catch(() => ({}));
    const name = str(body.name, "name", { required: true, max: 120 })!;
    const initials = name.split(" ").map((w) => w[0]?.toUpperCase() ?? "").filter(Boolean).slice(0, 2).join("");

    const data: Record<string, unknown> = {
      name,
      email: parseEmail(body.email, "email"),
      language: str(body.language, "language", { max: 8 }) || "de",
      initials: initials || "?",
    };

    if (body.password !== undefined && body.password !== "") {
      const password = str(body.password, "password", { max: 200 })!;
      if (password.length < 8) throw new ValidationError("Password must be at least 8 characters");
      data.password = await hashPassword(password);
    }

    const { password: _pw, googleId: _g, ...user } = await prisma.user.update({ where: { id }, data });
    return NextResponse.json({ ...user, hasPassword: !!_pw, hasGoogle: !!_g });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
