// Organization (tenant) context + role helpers.
//
// Every data query must be scoped to the caller's active organization. The
// active org is the user's first membership, overridable via the `activeOrgId`
// cookie (validated against their memberships, so it can't be forged to an org
// they don't belong to).

import { headers, cookies } from "next/headers";
import { prisma } from "./prisma";
import type { Role } from "@prisma/client";

export type OrgMembership = { orgId: string; name: string; role: Role };
export type OrgContext = {
  userId: string;
  orgId: string;
  role: Role;
  memberships: OrgMembership[];
};

export const ACTIVE_ORG_COOKIE = "activeOrgId";

export async function getOrgContext(): Promise<OrgContext | null> {
  const h = await headers();
  const userId = h.get("x-user-id");
  if (!userId) return null;

  const memberships = await prisma.membership.findMany({
    where: { userId },
    include: { org: true },
    orderBy: { createdAt: "asc" },
  });
  if (memberships.length === 0) return null;

  const c = await cookies();
  const activeOrgId = c.get(ACTIVE_ORG_COOKIE)?.value;
  const active = memberships.find((m) => m.orgId === activeOrgId) ?? memberships[0];

  return {
    userId,
    orgId: active.orgId,
    role: active.role,
    memberships: memberships.map((m) => ({ orgId: m.orgId, name: m.org.name, role: m.role })),
  };
}

// VIEWER is read-only; everyone else can create/edit.
export function canWrite(role: Role): boolean {
  return role !== "VIEWER";
}

// Only OWNER/ADMIN may delete records.
export function canDelete(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN";
}
