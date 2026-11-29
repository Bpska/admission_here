import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const college = await db.college.findUnique({
    where: { id },
    include: {
      sections: { orderBy: { order: "asc" }, include: { items: { orderBy: { order: "asc" } } } },
      courses: { include: { course: true } },
      placements: true,
      rankings: true,
      accreditations: true,
      approvals: true,
      mediaItems: true,
      contacts: true,
      hostels: true,
      facilitiesList: true,
      admissions: true,
      scholarships: true,
      recruiters: true,
      internships: true,
      facultyMembers: true,
      researchWorks: true,
      startups: true,
      collaborations: true,
      documents: true,
    },
  });

  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const safeJson = JSON.stringify(college, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2);
  return new NextResponse(safeJson, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${college.slug}-complete-profile.json"`,
    },
  });
}
