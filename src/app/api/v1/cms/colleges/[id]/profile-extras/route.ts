import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";

const ExtrasSchema = z.discriminatedUnion("resource", [
  z.object({
    resource: z.literal("accreditation"),
    body: z.string().trim().min(1, "Body is required"),
    grade: z.string().trim().optional(),
    score: z.string().trim().optional(),
    cycle: z.string().trim().optional(),
    year: z.number().int().min(1950).max(2100).nullable().optional(),
    validUntil: z.string().datetime().nullable().optional(),
    certificateUrl: z.string().trim().optional(),
    isVerified: z.boolean().default(false),
  }),
  z.object({
    resource: z.literal("approval"),
    authority: z.string().trim().min(1, "Authority is required"),
    approvalType: z.string().trim().optional(),
    approvalNumber: z.string().trim().optional(),
    applicableTo: z.string().trim().optional(),
    approvalYear: z.number().int().min(1950).max(2100).nullable().optional(),
    validUntil: z.string().datetime().nullable().optional(),
    documentUrl: z.string().trim().optional(),
    verificationUrl: z.string().trim().optional(),
    isVerified: z.boolean().default(false),
  }),
  z.object({
    resource: z.literal("media"),
    category: z.string().trim().min(1).default("Campus"),
    url: z.string().trim().min(1, "Image URL is required"),
    title: z.string().trim().optional(),
    caption: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    isFeatured: z.boolean().default(false),
    isVisible: z.boolean().default(true),
  }),
  z.object({
    resource: z.literal("contact"),
    department: z.string().trim().min(1, "Department is required"),
    contactName: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    email: z.string().trim().optional(),
    whatsapp: z.string().trim().optional(),
  }),
]);

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [accreditations, approvals, mediaItems, contacts] = await Promise.all([
    db.collegeAccreditation.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeApproval.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeMedia.findMany({ where: { collegeId: id }, orderBy: { order: "asc" } }),
    db.collegeContact.findMany({ where: { collegeId: id }, orderBy: { order: "asc" } }),
  ]);

  return NextResponse.json({ success: true, accreditations, approvals, mediaItems, contacts });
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
  const parsed = ExtrasSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const d = parsed.data;
  let record: any;

  if (d.resource === "accreditation") {
    record = await db.collegeAccreditation.create({
      data: {
        collegeId: id,
        body: d.body,
        grade: d.grade || null,
        score: d.score || null,
        cycle: d.cycle || null,
        year: d.year ?? null,
        validUntil: d.validUntil ? new Date(d.validUntil) : null,
        certificateUrl: d.certificateUrl || null,
        isVerified: d.isVerified,
      },
    });
  } else if (d.resource === "approval") {
    record = await db.collegeApproval.create({
      data: {
        collegeId: id,
        authority: d.authority,
        approvalType: d.approvalType || null,
        approvalNumber: d.approvalNumber || null,
        applicableTo: d.applicableTo || null,
        approvalYear: d.approvalYear ?? null,
        validUntil: d.validUntil ? new Date(d.validUntil) : null,
        documentUrl: d.documentUrl || null,
        verificationUrl: d.verificationUrl || null,
        isVerified: d.isVerified,
      },
    });
  } else if (d.resource === "media") {
    record = await db.collegeMedia.create({
      data: {
        collegeId: id,
        category: d.category,
        url: d.url,
        title: d.title || null,
        caption: d.caption || null,
        altText: d.altText || null,
        isFeatured: d.isFeatured,
        isVisible: d.isVisible,
      },
    });
  } else {
    record = await db.collegeContact.create({
      data: {
        collegeId: id,
        department: d.department,
        contactName: d.contactName || null,
        phone: d.phone || null,
        email: d.email || null,
        whatsapp: d.whatsapp || null,
      },
    });
  }

  try {
    revalidatePath(`/college/${college.slug}`);
  } catch {}

  return NextResponse.json({ success: true, record });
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
  const parsed = z
    .object({
      resource: z.enum(["accreditation", "approval", "media", "contact"]),
      recordId: z.string().uuid(),
    })
    .safeParse(body);

  if (!parsed.success) return NextResponse.json({ error: "Invalid delete request" }, { status: 400 });

  const { resource, recordId } = parsed.data;
  if (resource === "accreditation") {
    await db.collegeAccreditation.deleteMany({ where: { id: recordId, collegeId: id } });
  } else if (resource === "approval") {
    await db.collegeApproval.deleteMany({ where: { id: recordId, collegeId: id } });
  } else if (resource === "media") {
    await db.collegeMedia.deleteMany({ where: { id: recordId, collegeId: id } });
  } else {
    await db.collegeContact.deleteMany({ where: { id: recordId, collegeId: id } });
  }

  return NextResponse.json({ success: true });
}
