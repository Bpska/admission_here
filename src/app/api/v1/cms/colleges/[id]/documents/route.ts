import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";

const DocumentSchema = z.object({
  title: z.string().trim().min(1, "Document title is required"),
  category: z.string().trim().default("Official College Brochure"),
  url: z.string().trim().min(1, "Document URL is required"),
  academicYear: z.string().trim().optional(),
  description: z.string().trim().optional(),
  isPublic: z.boolean().default(true),
  isVerified: z.boolean().default(false),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const documents = await db.collegeDocument.findMany({
    where: { collegeId: id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, documents });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = DocumentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid document" }, { status: 400 });
  }

  const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const doc = await db.collegeDocument.create({
    data: { collegeId: id, ...parsed.data },
  });

  try {
    revalidatePath(`/college/${college.slug}`);
  } catch {}

  return NextResponse.json({ success: true, document: doc });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = z.object({ recordId: z.string().uuid() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid recordId" }, { status: 400 });

  await db.collegeDocument.deleteMany({ where: { id: parsed.data.recordId, collegeId: id } });
  return NextResponse.json({ success: true });
}
