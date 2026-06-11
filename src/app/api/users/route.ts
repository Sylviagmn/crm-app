export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/password";
import { str, email as parseEmail, ValidationError } from "@/lib/validate";

// Authenticated (enforced by proxy). Returns the team roster without secrets.
export async function GET() {
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(
    users.map(({ password, googleId, ...u }) => ({ ...u, hasPassword: !!password, hasGoogle: !!googleId })),
  );
}

// Public self-signup.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = str(body.name, "name", { required: true, max: 120 })!;
    const email = parseEmail(body.email, "email");
    if (!email) throw new ValidationError("email is required");
    const password = str(body.password, "password", { required: true, max: 200 })!;
    if (password.length < 8) throw new ValidationError("Password must be at least 8 characters");
    const language = str(body.language, "language", { max: 8 }) || "de";

    const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
    if (existing) {
      return NextResponse.json({ error: "email already exists" }, { status: 409 });
    }

    const initials = name.split(" ").map((w) => w[0]?.toUpperCase() ?? "").filter(Boolean).slice(0, 2).join("") || "?";
    const colors = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4", "#EC4899"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const orgName = str(body.orgName, "orgName", { max: 120 }) || `${name}'s Organization`;

    // New account gets its own organization, owned by the user.
    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { name, email, language, initials, color, password: await hashPassword(password) },
      });
      const org = await tx.organization.create({ data: { name: orgName } });
      await tx.membership.create({ data: { userId: u.id, orgId: org.id, role: "OWNER" } });
      return u;
    });
    const { password: _pw, googleId: _g, ...safe } = user;
    void _pw; void _g;
    return NextResponse.json({ ...safe, hasPassword: true }, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
