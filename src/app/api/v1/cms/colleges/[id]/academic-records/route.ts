import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";

const AcademicRecordSchema = z.discriminatedUnion("resource", [
  z.object({
    resource: z.literal("recruiter"),
    companyName: z.string().trim().min(1, "Company name is required"),
    industryType: z.string().trim().optional(),
    jobRoles: z.string().trim().optional(),
    recruitmentYear: z.number().int().nullable().optional(),
    studentsRecruited: z.number().int().nullable().optional(),
    packageInr: z.number().int().nullable().optional(),
    websiteUrl: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("internship"),
    companyName: z.string().trim().min(1, "Company name is required"),
    internshipType: z.string().trim().optional(),
    isPaid: z.boolean().default(true),
    duration: z.string().trim().optional(),
    stipend: z.string().trim().optional(),
    eligibleCourses: z.string().trim().optional(),
    academicYear: z.number().int().nullable().optional(),
  }),
  z.object({
    resource: z.literal("faculty"),
    name: z.string().trim().min(1, "Faculty name is required"),
    designation: z.string().trim().optional(),
    department: z.string().trim().optional(),
    qualification: z.string().trim().optional(),
    experienceYrs: z.number().int().nullable().optional(),
    specialization: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("research"),
    title: z.string().trim().min(1, "Research title is required"),
    category: z.string().trim().optional(),
    department: z.string().trim().optional(),
    year: z.number().int().nullable().optional(),
    fundingOrg: z.string().trim().optional(),
    fundingAmount: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("startup"),
    name: z.string().trim().min(1, "Startup name is required"),
    founderName: z.string().trim().optional(),
    founderType: z.enum(["Student", "Alumni", "Faculty"]).default("Student"),
    category: z.string().trim().optional(),
    estYear: z.number().int().nullable().optional(),
    incubationCentre: z.string().trim().optional(),
    fundingDetails: z.string().trim().optional(),
  }),
  z.object({
    resource: z.literal("collaboration"),
    organizationName: z.string().trim().min(1, "Organization name is required"),
    collaborationType: z.string().trim().optional(),
    studentBenefits: z.string().trim().optional(),
    mouDocumentUrl: z.string().trim().optional(),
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

  const [recruiters, internships, facultyMembers, researchWorks, startups, collaborations] = await Promise.all([
    db.collegeRecruiter.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeInternship.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeFaculty.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeResearch.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeStartup.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
    db.collegeCollaboration.findMany({ where: { collegeId: id }, orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({
    success: true,
    recruiters: recruiters.map((r) => ({ ...r, packageInr: r.packageInr ? Number(r.packageInr) : null })),
    internships,
    facultyMembers,
    researchWorks,
    startups,
    collaborations,
  });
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
  const parsed = AcademicRecordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const college = await db.college.findUnique({ where: { id }, select: { slug: true } });
  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const d = parsed.data;
  let record: any;

  if (d.resource === "recruiter") {
    const { resource: _r, packageInr, ...rest } = d;
    record = await db.collegeRecruiter.create({
      data: { collegeId: id, ...rest, packageInr: packageInr ? BigInt(packageInr) : null },
    });
    record = { ...record, packageInr: record.packageInr ? Number(record.packageInr) : null };
  } else if (d.resource === "internship") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeInternship.create({ data: { collegeId: id, ...rest } });
  } else if (d.resource === "faculty") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeFaculty.create({ data: { collegeId: id, ...rest } });
  } else if (d.resource === "research") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeResearch.create({ data: { collegeId: id, ...rest } });
  } else if (d.resource === "startup") {
    const { resource: _r, ...rest } = d;
    record = await db.collegeStartup.create({ data: { collegeId: id, ...rest } });
  } else {
    const { resource: _r, ...rest } = d;
    record = await db.collegeCollaboration.create({ data: { collegeId: id, ...rest } });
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
      resource: z.enum(["recruiter", "internship", "faculty", "research", "startup", "collaboration"]),
      recordId: z.string().uuid(),
    })
    .safeParse(body);

  if (!parsed.success) return NextResponse.json({ error: "Invalid delete request" }, { status: 400 });

  const { resource, recordId } = parsed.data;
  if (resource === "recruiter") await db.collegeRecruiter.deleteMany({ where: { id: recordId, collegeId: id } });
  else if (resource === "internship") await db.collegeInternship.deleteMany({ where: { id: recordId, collegeId: id } });
  else if (resource === "faculty") await db.collegeFaculty.deleteMany({ where: { id: recordId, collegeId: id } });
  else if (resource === "research") await db.collegeResearch.deleteMany({ where: { id: recordId, collegeId: id } });
  else if (resource === "startup") await db.collegeStartup.deleteMany({ where: { id: recordId, collegeId: id } });
  else await db.collegeCollaboration.deleteMany({ where: { id: recordId, collegeId: id } });

  return NextResponse.json({ success: true });
}
