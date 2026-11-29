import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";
import { COLLEGE_ITEM_TYPES, sanitizeCollegeItemContent } from "@/lib/college-sections-map";

const ItemCreateSchema = z.object({
  sectionId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  type: z.enum(COLLEGE_ITEM_TYPES).default("paragraph"),
  isVisible: z.boolean().default(true),
  content: z.any().optional(),
});

const ItemPatchSchema = z.object({
  itemId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  action: z.enum(["update", "toggleVisibility", "reorder"]).default("update"),
  title: z.string().trim().min(2).max(140).optional(),
  type: z.enum(COLLEGE_ITEM_TYPES).optional(),
  isVisible: z.boolean().optional(),
  content: z.any().optional(),
  orderedIds: z.array(z.string().uuid()).optional(),
});

const ItemDeleteSchema = z.object({
  itemId: z.string().uuid(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const parsed = ItemCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid item" }, { status: 400 });
    }

    const section = await db.collegeSection.findFirst({
      where: { id: parsed.data.sectionId, collegeId: id },
      include: { college: { select: { slug: true } }, items: { select: { order: true } } },
    });
    if (!section) return NextResponse.json({ error: "Section not found" }, { status: 404 });

    const maxOrder = section.items.reduce((max, item) => Math.max(max, item.order), 0);
    const slugKey =
      parsed.data.title
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 60) || `item-${randomUUID().slice(0, 6)}`;

    const sanitizedContent = sanitizeCollegeItemContent(parsed.data.content);

    const item = await db.collegeItem.create({
      data: {
        sectionId: section.id,
        key: `${slugKey}-${randomUUID().slice(0, 4)}`,
        title: parsed.data.title,
        type: parsed.data.type,
        isVisible: parsed.data.isVisible,
        order: maxOrder + 1,
        content: sanitizedContent as any,
      },
    });

    try {
      revalidatePath(`/college/${section.college.slug}`);
    } catch {}

    return NextResponse.json({ success: true, item });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to create item" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const parsed = ItemPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid update" }, { status: 400 });
    }

    const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
    if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

    const { action, itemId, sectionId, title, type, isVisible, content, orderedIds } = parsed.data;

    if (action === "reorder" && sectionId && orderedIds && orderedIds.length > 0) {
      await db.$transaction(
        orderedIds.map((itId, idx) =>
          db.collegeItem.updateMany({
            where: { id: itId, sectionId },
            data: { order: idx + 1 },
          })
        )
      );
      try {
        revalidatePath(`/college/${college.slug}`);
      } catch {}
      return NextResponse.json({ success: true });
    }

    if (!itemId) return NextResponse.json({ error: "itemId is required" }, { status: 400 });

    const existing = await db.collegeItem.findFirst({
      where: { id: itemId, section: { collegeId: id } },
    });
    if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    const data: Record<string, any> = {};
    if (title !== undefined) data.title = title;
    if (type !== undefined) data.type = type;
    if (isVisible !== undefined) data.isVisible = isVisible;
    if (content !== undefined) data.content = sanitizeCollegeItemContent(content);

    const updated = await db.collegeItem.update({
      where: { id: itemId },
      data,
    });

    try {
      revalidatePath(`/college/${college.slug}`);
    } catch {}

    return NextResponse.json({ success: true, item: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkAdminAccess("colleges");
    if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const parsed = ItemDeleteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid itemId" }, { status: 400 });

    const existing = await db.collegeItem.findFirst({
      where: { id: parsed.data.itemId, section: { collegeId: id } },
      include: { section: { include: { college: { select: { slug: true } } } } },
    });
    if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    await db.collegeItem.delete({ where: { id: existing.id } });

    try {
      revalidatePath(`/college/${existing.section.college.slug}`);
    } catch {}

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete item" }, { status: 500 });
  }
}
