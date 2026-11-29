import { db } from "@/lib/db";
import { COLLEGE_SECTIONS_MAP } from "@/lib/college-sections-map";

/**
 * Idempotently seeds all 14 default sections and their sub-topics for a college.
 * Never overwrites or deletes existing sections or filled items.
 */
export async function seedDefaultSectionsForCollege(collegeId: string) {
  let createdSections = 0;
  let createdItems = 0;

  for (const secDef of COLLEGE_SECTIONS_MAP) {
    let section = await db.collegeSection.findUnique({
      where: { collegeId_key: { collegeId, key: secDef.key } },
    });

    if (!section) {
      section = await db.collegeSection.create({
        data: {
          collegeId,
          key: secDef.key,
          title: secDef.title,
          icon: secDef.icon,
          order: secDef.order,
          isVisible: true,
        },
      });
      createdSections++;
    }

    for (let idx = 0; idx < secDef.items.length; idx++) {
      const itemDef = secDef.items[idx];
      const existingItem = await db.collegeItem.findUnique({
        where: { sectionId_key: { sectionId: section.id, key: itemDef.key } },
        select: { id: true },
      });

      if (!existingItem) {
        await db.collegeItem.create({
          data: {
            sectionId: section.id,
            key: itemDef.key,
            title: itemDef.title,
            order: idx + 1,
            isVisible: true,
            type: itemDef.defaultType,
            content: {},
          },
        });
        createdItems++;
      }
    }
  }

  return { createdSections, createdItems };
}
