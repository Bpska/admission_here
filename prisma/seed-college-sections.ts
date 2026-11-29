import { PrismaClient } from "@prisma/client";
import { seedDefaultSectionsForCollege } from "../src/lib/college-sections-seed";

const prisma = new PrismaClient();

async function main() {
  const colleges = await prisma.college.findMany({ select: { id: true, name: true } });
  console.log(`Seeding 14 college information sections for ${colleges.length} colleges...`);
  let totalSections = 0;
  let totalItems = 0;

  for (const college of colleges) {
    const res = await seedDefaultSectionsForCollege(college.id);
    totalSections += res.createdSections;
    totalItems += res.createdItems;
  }

  console.log(`Done! Created ${totalSections} sections and ${totalItems} sub-topic items.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
