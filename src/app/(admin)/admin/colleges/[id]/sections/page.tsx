import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { CollegeSectionsManager } from "@/components/admin/CollegeSectionsManager";
import { CollegeAiAssistant } from "@/components/admin/CollegeAiAssistant";
import type { CollegeItemContent } from "@/lib/college-sections-map";

export const revalidate = 0;

export default async function AdminCollegeSectionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="College Sections Manager"
        allowedFeatures={access.permissions}
      />
    );
  }

  const { id } = await params;
  if (!canAccessCollege(access, id)) notFound();

  const college = await db.college.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      sections: {
        orderBy: { order: "asc" },
        include: {
          items: {
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });

  if (!college) notFound();

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/colleges"
            className="p-2 rounded-lg border hover:bg-accent text-muted-foreground"
            aria-label="Back to colleges"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">
              College Information Sections
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage all 14 structured sections and sub-topics for {college.name}.
            </p>
          </div>
        </div>

        <Link
          href={`/college/${college.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border bg-background px-4 py-2 text-xs font-bold hover:bg-accent"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View Public Page</span>
        </Link>
      </div>

      <CollegeAiAssistant collegeId={college.id} />
      <CollegeSectionsManager
        collegeId={college.id}
        collegeName={college.name}
        initialSections={college.sections.map((s) => ({
          id: s.id,
          collegeId: s.collegeId,
          key: s.key,
          title: s.title,
          icon: s.icon,
          order: s.order,
          isVisible: s.isVisible,
          items: s.items.map((it) => ({
            id: it.id,
            sectionId: it.sectionId,
            key: it.key,
            title: it.title,
            order: it.order,
            isVisible: it.isVisible,
            type: it.type,
            content: (it.content || {}) as CollegeItemContent,
          })),
        }))}
      />
    </div>
  );
}
