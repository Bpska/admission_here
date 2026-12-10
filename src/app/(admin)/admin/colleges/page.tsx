import { staffDisplayName } from "@/lib/staff-display";
import Link from "next/link";
import { db } from "@/lib/db";
import { Building2, Plus } from "lucide-react";
import { checkAdminAccess, collegeScope } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { AdminCollegesDirectory } from "@/components/admin/AdminCollegesDirectory";

export const revalidate = 0;

export default async function AdminCollegesPage({ searchParams }: {
  searchParams: Promise<{ submitted?: string; q?: string }>;
}) {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="Colleges Directory"
        allowedFeatures={access.permissions}
      />
    );
  }

  const { submitted, q } = await searchParams;
  const [colleges, submissions] = await Promise.all([db.college.findMany({
    where: collegeScope(access),
    orderBy: [{ nirfRank: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: { courses: true, reviews: true, leads: true },
      },
    },
  }), db.collegeApprovalRequest.findMany({
    where: {
      actionType: "CREATE",
      ...(access.isSuperAdmin ? { status: "PENDING" as const } : { staffId: access.userId }),
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true, title: true, status: true, adminFeedback: true, createdAt: true,
      staff: { select: { name: true, designation: true } },
    },
  })]);
  const submittedRequest = submissions.find(request => request.id === submitted);
  const submissionLabels = {
    PENDING: "Awaiting admin approval",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    REVISION_REQUESTED: "Revision requested",
  };

  const totalCount = colleges.length;
  const publishedCount = colleges.filter((c) => c.isPublished).length;
  const draftCount = totalCount - publishedCount;

  return (
    <div className="space-y-6 max-w-7xl">
      {submittedRequest && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="font-bold">College submitted successfully.</p>
          <p>{submissionLabels[submittedRequest.status]}. Track your submission below or in <Link href="/admin/approvals" className="font-semibold underline">Staff Approvals</Link>.</p>
        </div>
      )}
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Building2 className="w-4 h-4" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Colleges Master Directory
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Manage institutional profiles, logos, campus gallery, fees, hostel, eligibility, and SEO discovery.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/colleges/new"
            className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center gap-1.5 hover:bg-primary/90 transition-colors shadow-2xs cursor-pointer"
            style={{ background: "#1a3068" }}
          >
            <Plus className="w-4 h-4" />
            <span>{access.isSuperAdmin ? "Add New College" : "Submit New College"}</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      {access.isSuperAdmin && (
        <div className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link href="/admin/colleges/bulk-upload" className="rounded-lg border bg-card px-4 py-3">Bulk Upload Colleges</Link>
          <a href="/api/v1/admin/college-imports/template" className="rounded-lg border bg-card px-4 py-3">Download Excel Template</a>
          <Link href="/admin/colleges/import-history" className="rounded-lg border bg-card px-4 py-3">Import History</Link>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground">Total Institutions</span>
          <p className="text-2xl font-black text-foreground mt-1">{totalCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Directory database</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground">Published Live</span>
          <p className="text-2xl font-black text-emerald-700 mt-1">{publishedCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Visible to students</p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground">Draft Profiles</span>
          <p className="text-2xl font-black text-amber-700 mt-1">{draftCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Pending publication</p>
        </div>


      </div>

      {(!access.isSuperAdmin || submissions.length > 0) && (
        <section className="rounded-2xl border bg-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">{access.isSuperAdmin ? "New colleges awaiting approval" : "My college submissions"}</h2>
              <p className="text-xs text-muted-foreground mt-1">
                {access.isSuperAdmin
                  ? "Review staff submissions before adding them to the public directory."
                  : "New colleges stay here until the administrator reviews them. Approved colleges are assigned to you automatically."}
              </p>
            </div>
            <Link href="/admin/approvals" className="text-sm font-semibold text-primary underline">
              {access.isSuperAdmin ? "Review staff submissions" : "View all submissions"}
            </Link>
          </div>
          {submissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven’t submitted a college yet. Use Submit New College to send one for admin approval.</p>
          ) : (
            <ul className="divide-y">
              {submissions.map(request => (
                <li key={request.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold break-words">{request.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {access.isSuperAdmin && `${staffDisplayName(request.staff)} · `}
                      {request.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </p>
                    {request.adminFeedback && <p className="text-xs text-muted-foreground mt-1 break-words">Admin feedback: {request.adminFeedback}</p>}
                  </div>
                  <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${request.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" : request.status === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                    {submissionLabels[request.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Colleges Data Table with Search */}
      <AdminCollegesDirectory
        colleges={colleges.map((c) => ({
          id: c.id,
          name: c.name,
          shortName: c.shortName,
          slug: c.slug,
          logoUrl: c.logoUrl,
          city: c.city,
          district: c.district,
          state: c.state,
          ownershipType: c.ownershipType,
          isPublished: c.isPublished,
          _count: c._count,
        }))}
        isSuperAdmin={access.isSuperAdmin}
        initialQuery={q || ""}
      />
    </div>
  );
}
