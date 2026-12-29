const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const STARTER_CARDS = [
  {
    slug: "colleges-under-1-lakh",
    title: "Colleges Under ₹1 Lakh",
    description:
      "Affordable degree, technical, and management colleges with total fees under ₹1 Lakh.",
    icon: "IndianRupee",
    sortOrder: 1,
  },
  {
    slug: "top-colleges-under-1-5-lakh",
    title: "Top Colleges Under ₹1.5 Lakh",
    description:
      "Budget-friendly verified institutes offering quality programs under ₹1.5 Lakh total fees.",
    icon: "Wallet",
    sortOrder: 2,
  },
  {
    slug: "top-colleges-under-2-lakh",
    title: "Top Colleges Under ₹2 Lakh",
    description:
      "High-ROI universities and engineering/management colleges with total fees under ₹2 Lakh.",
    icon: "Coins",
    sortOrder: 3,
  },
  {
    slug: "bihar-scholarship-student-special",
    title: "Bihar Scholarship Student Special",
    description:
      "Institutions supporting Bihar Student Credit Card (BSCC) & state scholarship students.",
    icon: "Award",
    sortOrder: 4,
  },
  {
    slug: "btech-lateral-entry-special",
    title: "B.Tech Lateral Entry Special",
    description:
      "Direct 2nd-year B.Tech lateral entry admissions for Diploma and B.Sc graduates.",
    icon: "GraduationCap",
    sortOrder: 5,
  },
  {
    slug: "flexible-non-attending-mba",
    title: "Flexible MBA (No Mandatory Daily Classes)",
    description:
      "Working-friendly & flexible MBA programs ideal for students who cannot attend daily regular classes.",
    icon: "BriefcaseBusiness",
    sortOrder: 6,
  },
];

async function main() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MostSearchedCard" (
      "id" UUID NOT NULL DEFAULT gen_random_uuid(),
      "slug" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "icon" TEXT NOT NULL DEFAULT 'GraduationCap',
      "sortOrder" INTEGER NOT NULL DEFAULT 1,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "collegeSlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "MostSearchedCard_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "MostSearchedCard_slug_key" ON "MostSearchedCard"("slug");
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "MostSearchedCard_isActive_sortOrder_idx" ON "MostSearchedCard"("isActive", "sortOrder");
  `);

  const existing = await prisma.$queryRaw`SELECT COUNT(*)::int AS cnt FROM "MostSearchedCard"`;
  const count = Number(existing[0]?.cnt || 0);
  if (count > 0) {
    console.log(`MostSearchedCard already has ${count} row(s); skipping initial seed.`);
    return;
  }

  for (const card of STARTER_CARDS) {
    await prisma.$executeRaw`
      INSERT INTO "MostSearchedCard" ("slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt")
      VALUES (${card.slug}, ${card.title}, ${card.description}, ${card.icon}, ${card.sortOrder}, true, ARRAY[]::text[], NOW(), NOW())
    `;
  }
  console.log(`Inserted ${STARTER_CARDS.length} MostSearchedCard starter rows into PostgreSQL.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
