import { Images } from "lucide-react";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { AdminHeroSliderManager } from "@/components/admin/AdminHeroSliderManager";
import { getAdminHeroSliderData, MAX_ACTIVE_HERO_SLIDES } from "@/lib/hero-slider";

export const revalidate = 0;

export default async function AdminHeroSliderPage() {
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Hero Slider Management"
        allowedFeatures={access.permissions}
      />
    );
  }

  const { slides, intervalSeconds } = await getAdminHeroSliderData();

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Images className="w-4 h-4" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Homepage Hero Background Slider
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Upload up to {MAX_ACTIVE_HERO_SLIDES} background images, control their slide numbering, and set the rotation speed for the homepage hero section.
          </p>
        </div>
      </div>

      <AdminHeroSliderManager
        initialSlides={slides}
        initialIntervalSeconds={intervalSeconds}
        maxActiveSlides={MAX_ACTIVE_HERO_SLIDES}
      />
    </div>
  );
}
