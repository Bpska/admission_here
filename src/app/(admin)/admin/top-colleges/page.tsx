import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { AdminTopCollegesManager } from "@/components/admin/AdminTopCollegesManager";

export const revalidate = 0;

export default async function AdminTopCollegesPage() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Top Colleges & Universities in Odisha"
        allowedFeatures={access.permissions}
      />
    );
  }

  return <AdminTopCollegesManager />;
}
