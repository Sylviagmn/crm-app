// One-off backfill: attach all pre-existing data to a single default org.
//
// Run AFTER applying the 20260611120000_add_organizations migration:
//   node scripts/backfill-orgs.mjs
// Optionally set the org name:  BACKFILL_ORG_NAME="Logora" node scripts/backfill-orgs.mjs
//
// Idempotent: only rows with a NULL orgId are updated; memberships are upserted.
// The oldest user becomes OWNER, everyone else MEMBER.

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const ORG_NAME = process.env.BACKFILL_ORG_NAME || "Logora";

async function main() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  if (users.length === 0) {
    console.log("No users found; nothing to backfill.");
    return;
  }

  let org = await prisma.organization.findFirst({ orderBy: { createdAt: "asc" } });
  if (!org) {
    org = await prisma.organization.create({ data: { name: ORG_NAME } });
    console.log(`Created organization "${org.name}" (${org.id})`);
  } else {
    console.log(`Reusing existing organization "${org.name}" (${org.id})`);
  }

  for (let i = 0; i < users.length; i++) {
    const role = i === 0 ? "OWNER" : "MEMBER";
    await prisma.membership.upsert({
      where: { userId_orgId: { userId: users[i].id, orgId: org.id } },
      update: {},
      create: { userId: users[i].id, orgId: org.id, role },
    });
  }
  console.log(`Ensured ${users.length} membership(s) (oldest user = OWNER).`);

  for (const model of ["contact", "company", "deal", "activity"]) {
    const r = await prisma[model].updateMany({ where: { orgId: null }, data: { orgId: org.id } });
    console.log(`  ${model}: set orgId on ${r.count} row(s).`);
  }

  console.log("Backfill complete.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
