import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";

const CampusLifeSchema = z.discriminatedUnion("resource", [
  z.object({
    resource: z.literal("hostel"),
    name: z.string().trim().min(1, "Hostel name is required"),
    hostelType: z.enum(["Boys", "Girls", "Other"]).default("Boys"),
    location: z.string().trim().optional(),
    roomType: z.string().trim().optional(),
    sharingCapacity: z.number().int().nullable().optional(),
    totalCapacity: z.number().int().nullable().optional(),
    isAc: z.boolean().default(false),
    annualFeeInr: z.number().int().nullable().optional(),
    monthlyFeeInr: z.number().int().nullable().optional(),
    messFeeInr: z.number().int().nullable().optional(),
    securityDepositInr: z.number().int().nullable().optional(),
    foodType: z.string().trim().optional(),
    wifiAvailable: z.boolean().default(true),
    laundryAvailable: z.boolean().default(false),
    description: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("facility"),
    name: z.string().trim().min(1, "Facility name is required"),
    category: z.string().trim().default("Campus"),
    isAvailable: z.boolean().default(true),
    description: z.string().trim().optional(),
    operatingHours: z.string().trim().optional(),
    capacity: z.string().trim().optional(),
    additionalCharges: z.string().trim().optional(),
    isFeatured: z.boolean().default(false),
  }),
  z.object({
    resource: z.literal("admission"),
    session: z.string().trim().min(2, "Academic session is required"),
    status: z.enum(["OPEN", "UPCOMING", "CLOSED"]).default("OPEN"),
    entranceExam: z.string().trim().optional(),
    counsellingDates: z.string().trim().optional(),
    eligibility: z.string().trim().optional(),
    procedure: z.string().trim().optional(),
    managementQuota: z.boolean().default(false),
    directAdmission: z.boolean().default(false),
    lateralEntry: z.boolean().default(false),
    applicationFeeInr: z.number().int().nullable().optional(),
    applicationUrl: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("scholarship"),
    name: z.string().trim().min(1, "Scholarship name is required"),
    scholarshipType: z.string().trim().default("Merit-Based"),
    providerType: z.enum(["Government", "Private", "Institutional"]).default("Institutional"),
    applicableState: z.string().trim().optional(),
    applicableCategory: z.string().trim().optional(),
    applicableCourses: z.string().trim().optional(),
    eligibility: z.string().trim().optional(),
    amountInr: z.number().int().nullable().optional(),
    feeWaiverPct: z.number().nullable().optional(),
    applicationUrl: z.string().trim().optional(),
    isVerified: z.boolean().default(false),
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

  const [hostels, facilities, admissions, scholarships] = await Promise.all([
    db.collegeHostel.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeFacility.findMany({ where: { collegeId: id }, orderBy: { order: "asc" } }),
    db.collegeAdmission.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeScholarship.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({ success: true, hostels, facilities, admissions, scholarships });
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
  const parsed = CampusLifeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const d = parsed.data;
  let record: any;

  if (d.resource === "hostel") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeHostel.create({ data: { collegeId: id, ...rest } });
  } else if (d.resource === "facility") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeFacility.create({ data: { collegeId: id, ...rest } });
  } else if (d.resource === "admission") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeAdmission.create({ data: { collegeId: id, ...rest } });
  } else {
    const { resource: _r, ...rest } = d;
    record = await db.collegeScholarship.create({ data: { collegeId: id, ...rest } });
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
      resource: z.enum(["hostel", "facility", "admission", "scholarship"]),
      recordId: z.string().uuid(),
    })
    .safeParse(body);

  if (!parsed.success) return NextResponse.json({ error: "Invalid delete request" }, { status: 400 });

  const { resource, recordId } = parsed.data;
  if (resource === "hostel") {
    await db.collegeHostel.deleteMany({ where: { id: recordId, collegeId: id } });
  } else if (resource === "facility") {
    await db.collegeFacility.deleteMany({ where: { id: recordId, collegeId: id } });
  } else if (resource === "admission") {
    await db.collegeAdmission.deleteMany({ where: { id: recordId, collegeId: id } });
  } else {
    await db.collegeScholarship.deleteMany({ where: { id: recordId, collegeId: id } });
  }

  return NextResponse.json({ success: true });
}
