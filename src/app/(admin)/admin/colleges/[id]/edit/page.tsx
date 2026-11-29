import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { checkAdminAccess, canAccessCollege } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { EditCollegeClient } from "./EditCollegeClient";
import { CollegeProfileExtrasManager } from "@/components/admin/CollegeProfileExtrasManager";
import { CollegeCampusRecordsManager } from "@/components/admin/CollegeCampusRecordsManager";
import { CollegeAcademicRecordsManager } from "@/components/admin/CollegeAcademicRecordsManager";
import { CollegeDocumentsManager } from "@/components/admin/CollegeDocumentsManager";

interface EditCollegePageProps {
  params: Promise<{ id: string }>;
}

export const revalidate = 0;

export default async function EditCollegePage({ params }: EditCollegePageProps) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Colleges Directory"
        allowedFeatures={access.permissions}
      />
    );
  }

  const { id } = await params;
  if (!canAccessCollege(access, id)) notFound();

  const college = await db.college.findUnique({
    where: { id },
    include: {
      courses: {
        include: { course: true },
      },
    },
  });

  if (!college) notFound();

  return (
    <div className="space-y-8">
      <EditCollegeClient college={college as any} />
      <CollegeProfileExtrasManager collegeId={college.id} />
      <CollegeCampusRecordsManager collegeId={college.id} />
      <CollegeAcademicRecordsManager collegeId={college.id} />
      <CollegeDocumentsManager collegeId={college.id} />
    </div>
  );
}
