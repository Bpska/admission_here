import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";
import { isCollegeItemFilled } from "@/lib/college-sections-map";

const AiAssistSchema = z.object({
  task: z.enum(["overview", "highlights", "faqs", "seo", "missing-report"]),
  topicTitle: z.string().trim().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!canAccessCollege(access, id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = AiAssistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid AI assist request" }, { status: 400 });
  }

  const college = await db.college.findUnique({
    where: { id },
    include: {
      courses: { include: { course: true }, take: 10 },
      placements: { orderBy: { batchYear: "desc" }, take: 1 },
      sections: { include: { items: true } },
    },
  });

  if (!college) return NextResponse.json({ error: "College not found" }, { status: 404 });

  const { task } = parsed.data;

  if (task === "missing-report") {
    const emptyTopics: string[] = [];
    for (const sec of college.sections) {
      for (const item of sec.items) {
        if (!isCollegeItemFilled(item.content)) {
          emptyTopics.push(`${sec.title} → ${item.title}`);
        }
      }
    }
    return NextResponse.json({
      success: true,
      preview: {
        type: "missing-report",
        totalSections: college.sections.length,
        emptyCount: emptyTopics.length,
        sampleMissing: emptyTopics.slice(0, 25),
      },
    });
  }

  // Grounded facts only — never invent rankings, fees, or accreditations
  const facts = [
    `Institution: ${college.name}`,
    `Location: ${college.city}, ${college.state}`,
    college.estYear ? `Established: ${college.estYear}` : null,
    college.naacGrade ? `NAAC Grade: ${college.naacGrade}` : "NAAC Grade: Not disclosed",
    college.nirfRank ? `NIRF Rank: #${college.nirfRank}` : "NIRF Rank: Not disclosed",
    college.courses.length > 0
      ? `Courses: ${college.courses.map((c) => `${c.course.degree} (${c.specialization})`).join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  if (task === "seo") {
    const metaTitle = `${college.name}, ${college.city} — Admissions, Courses, Fees & Placements 2027`;
    const metaDescription = `Explore ${college.name} in ${college.city}, ${college.state}. View verified courses, fee structure, ${college.naacGrade ? `NAAC ${college.naacGrade} accreditation, ` : ""}and admission details.`;
    return NextResponse.json({
      success: true,
      preview: { type: "seo", metaTitle, metaDescription, source: "Verified College Profile" },
    });
  }

  if (task === "highlights") {
    const highlights = [
      { label: "Location", value: `${college.city}, ${college.state}` },
      ...(college.estYear ? [{ label: "Established", value: String(college.estYear) }] : []),
      ...(college.naacGrade ? [{ label: "NAAC Grade", value: college.naacGrade }] : []),
      ...(college.nirfRank ? [{ label: "NIRF Rank", value: `#${college.nirfRank}` }] : []),
      ...(college.courses.length > 0 ? [{ label: "Programmes", value: `${college.courses.length}+ Listed` }] : []),
    ];
    return NextResponse.json({
      success: true,
      preview: { type: "highlights", highlights, source: "Verified College Profile" },
    });
  }

  if (task === "faqs") {
    const faqs = [
      {
        question: `Where is ${college.name} located?`,
        answer: `${college.name} is located in ${college.city}, ${college.state}.`,
      },
      {
        question: `What programmes are offered at ${college.name}?`,
        answer:
          college.courses.length > 0
            ? `Listed programmes include ${college.courses.map((c) => `${c.course.degree} in ${c.specialization}`).join(", ")}.`
            : `Programme details are being updated; please check the Courses & Fees section or contact the admissions office.`,
      },
    ];
    return NextResponse.json({
      success: true,
      preview: { type: "faqs", faqs, source: "Verified College Profile" },
    });
  }

  // task === "overview"
  const overviewHtml = `<p><strong>${college.name}</strong> is located in ${college.city}, ${college.state}${college.estYear ? ` and was established in ${college.estYear}` : ""}.${college.naacGrade ? ` The institution holds NAAC ${college.naacGrade} accreditation.` : ""}</p><p>Verified institutional facts:</p><ul>${facts
    .split("\n")
    .map((line) => `<li>${line}</li>`)
    .join("")}</ul>`;

  return NextResponse.json({
    success: true,
    preview: { type: "overview", overviewHtml, source: "Verified College Profile" },
  });
}
