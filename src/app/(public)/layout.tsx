import { getPublicSiteData } from "@/lib/public-site-data";
import { CollegeComparison } from "@/components/public/CollegeComparison";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { MobileBottomNav } from "@/components/public/MobileBottomNav";
import { FloatingAiCounselor } from "@/components/ai/FloatingAiCounselor";
import { auth } from "@/lib/auth/config";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [siteData, session] = await Promise.all([
    getPublicSiteData(),
    auth(),
  ]);
  const user = session?.user as { name?: string | null; role?: string; designation?: string | null; managedCollegeId?: string | null } | undefined;
  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20 selection:text-primary pb-14 md:pb-0">
      <CollegeComparison>
      <Navbar categories={siteData.categories} exams={siteData.exams} account={user?.role ? { name: user.name || "User", role: user.role, designation: user.designation, managedCollegeId: user.managedCollegeId } : null} />
      <main className="flex-1 min-w-0">{children}</main>
      <Footer data={siteData.footer} />
      <FloatingAiCounselor exams={siteData.exams} />
      <MobileBottomNav firstExamSlug={siteData.footer.firstExamSlug} exams={siteData.exams} />
      </CollegeComparison>
    </div>
  );
}

