import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { isCollegeItemFilled } from "@/lib/college-sections-map";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const college = await db.college.findUnique({
    where: { slug, isPublished: true },
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      city: true,
      state: true,
      nirfRank: true,
      ratingOverall: true,
      logoUrl: true,
      coverImageUrl: true,
      sections: {
        where: { isVisible: true },
        orderBy: { order: "asc" },
        select: {
          id: true,
          key: true,
          title: true,
          icon: true,
          order: true,
          items: {
            where: { isVisible: true },
            orderBy: { order: "asc" },
            select: {
              id: true,
              key: true,
              title: true,
              order: true,
              type: true,
              content: true,
            },
          },
        },
      },
    },
  });

  if (!college) {
    return NextResponse.json({ error: "College not found" }, { status: 404 });
  }

  const visibleSections = college.sections
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => isCollegeItemFilled(item.content)),
    }))
    .filter((sec) => sec.items.length > 0);

  return NextResponse.json({
    college: {
      ...college,
      sections: visibleSections,
    },
  });
}
