import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";
import { seedDefaultSectionsForCollege } from "@/lib/college-sections-seed";

const SectionPatchSchema = z.object({
  action: z.enum(["toggleVisibility", "reorder", "updateTitle"]),
  sectionId: z.string().uuid().optional(),
  isVisible: z.boolean().optional(),
  title: z.string().trim().min(2).max(120).optional(),
  orderedIds: z.array(z.string().uuid()).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    if (!canAccessCollege(access, id)) {
      return NextResponse.json({ error: "College is not assigned to your account." }, { status: 403 });
    }

    const sections = await db.collegeSection.findMany({
      where: { collegeId: id },
      orderBy: { order: "asc" },
      include: {
        items: {
          orderBy: { order: "asc" },
        },
      },
    });

    return NextResponse.json({ success: true, sections });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load sections" }, { status: 500 });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    if (!canAccessCollege(access, id)) {
      return NextResponse.json({ error: "College is not assigned to your account." }, { status: 403 });
    }

    const college = await db.college.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!college) {
      return NextResponse.json({ error: "College not found" }, { status: 404 });
    }

    const seeded = await seedDefaultSectionsForCollege(id);
    const sections = await db.collegeSection.findMany({
      where: { collegeId: id },
      orderBy: { order: "asc" },
      include: { items: { orderBy: { order: "asc" } } },
    });

    try {
      revalidatePath(`/college/${college.slug}`);
    } catch {}

    return NextResponse.json({
      success: true,
      message: `Seeded ${seeded.createdSections} sections and ${seeded.createdItems} sub-topics.`,
      sections,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to seed sections" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    if (!canAccessCollege(access, id)) {
      return NextResponse.json({ error: "College is not assigned to your account." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = SectionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
    }

    const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
    if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

    const { action, sectionId, isVisible, title, orderedIds } = parsed.data;

    if (action === "toggleVisibility" && sectionId && typeof isVisible === "boolean") {
      await db.collegeSection.update({
        where: { id: sectionId, collegeId: id },
        data: { isVisible },
      });
    } else if (action === "updateTitle" && sectionId && title) {
      await db.collegeSection.update({
        where: { id: sectionId, collegeId: id },
        data: { title },
      });
    } else if (action === "reorder" && orderedIds && orderedIds.length > 0) {
      await db.$transaction(
        orderedIds.map((secId, index) =>
          db.collegeSection.update({
            where: { id: secId, collegeId: id },
            data: { order: index + 1 },
          })
        )
      );
    } else {
      return NextResponse.json({ error: "Incomplete section update payload" }, { status: 400 });
    }

    const sections = await db.collegeSection.findMany({
      where: { collegeId: id },
      orderBy: { order: "asc" },
      include: { items: { orderBy: { order: "asc" } } },
    });

    try {
      revalidatePath(`/college/${college.slug}`);
    } catch {}

    return NextResponse.json({ success: true, sections });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update section" }, { status: 500 });
  }
}
