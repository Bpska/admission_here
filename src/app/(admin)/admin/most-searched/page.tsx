import { Flame } from "lucide-react";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { AdminMostSearchedManager } from "@/components/admin/AdminMostSearchedManager";
import { getAdminMostSearchedCards } from "@/lib/most-searched";
import { db } from "@/lib/db";

export const revalidate = 0;

export default async function AdminMostSearchedPage() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Most Searched Colleges"
        allowedFeatures={access.permissions}
      />
    );
  }

  const [cards, publishedColleges] = await Promise.all([
    getAdminMostSearchedCards(),
    db.college.findMany({
      where: { isPublished: true },
      select: { slug: true, name: true, shortName: true, city: true, state: true },
      orderBy: [{ nirfRank: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-bold">
              <Flame className="w-4 h-4" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Most Searched Colleges Cards
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Create &amp; customize homepage &ldquo;Most Searched Colleges&rdquo; cards (fees under ₹1L / ₹1.5L / ₹2L, Bihar Scholarship, Lateral Entry, Flexible MBA, etc.) and choose which published colleges appear inside each card.
          </p>
        </div>
      </div>

      <AdminMostSearchedManager
        initialCards={cards}
        publishedColleges={publishedColleges}
      />
    </div>
  );
}
