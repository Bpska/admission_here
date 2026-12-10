import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { StudentPortal } from "@/components/public/StudentPortal";
import { portalDestination } from "@/lib/portal-navigation";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const session = await auth(); const user = session?.user as any;
  if (!user) redirect("/login?callbackUrl=%2Fstudent");
  if (user.role !== "STUDENT") redirect(portalDestination(user.role, user.managedCollegeId));
  const [exams, streamRows] = await Promise.all([
    db.exam.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    db.course.findMany({
      where: { offerings: { some: { college: { isPublished: true } } } },
      select: { stream: true },
      distinct: ["stream"],
      orderBy: { stream: "asc" },
    }),
  ]);
  return <StudentPortal exams={exams} streams={streamRows.map((r) => r.stream).filter(Boolean)} />;
}
