import { Layers } from "lucide-react";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { AdminDisciplineOrderManager } from "@/components/admin/AdminDisciplineOrderManager";
import { getAdminDisciplineOrderData } from "@/lib/academic-disciplines";

export const revalidate = 0;

export default async function AdminDisciplineCardsPage() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Academic Discipline Card Order"
        allowedFeatures={access.permissions}
      />
    );
  }

  const items = await getAdminDisciplineOrderData();

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1a3068] flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Academic Discipline Card Numbering
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Control which card shows 1st, 2nd, 3rd, etc. inside the &ldquo;Explore by Academic Discipline&rdquo; section on the homepage.
          </p>
        </div>
      </div>

      <AdminDisciplineOrderManager initialItems={items} />
    </div>
  );
}
