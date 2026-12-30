import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Info,
  MapPin,
} from "lucide-react";
import {
  getSeoDirectoryPageData,
  type SeoDirectoryCollegeRow,
} from "@/lib/seo-directory";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import {
  generateBreadcrumbJsonLd,
  generateFaqJsonLd,
  generateItemListJsonLd,
} from "@/lib/seo/json-ld";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { CollegeCard } from "@/components/public/CollegeCard";
import { collegeOwnershipLabel } from "@/lib/college-ownership";
import { formatInr } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface SeoDirectoryPageProps {
  params: Promise<{ seoSlug: string }>;
}

export async function generateMetadata({
  params,
}: SeoDirectoryPageProps): Promise<Metadata> {
  const { seoSlug } = await params;
  const result = await getSeoDirectoryPageData(seoSlug);

  if (!result || "redirectTo" in result) {
    return constructSeoMetadata({
      title: "Page Not Found",
      description: "The requested college directory page is not available.",
      noIndex: true,
    });
  }

  return constructSeoMetadata({
    title: result.metaTitle,
    description: result.metaDescription,
    canonicalPath: `/${result.parsed.canonicalSlug}`,
  });
}

function getRelevantCourse(
  college: SeoDirectoryCollegeRow,
  pattern?: RegExp,
) {
  if (pattern) {
    const matched = college.courses.find((off) =>
      pattern.test(
        [
          off.specialization,
          off.course.degree,
          off.course.fullName,
          off.course.stream,
        ]
          .filter(Boolean)
          .join(" "),
      ),
    );
    if (matched) return matched;
  }
  return college.courses[0] || null;
}

function getHostelLabel(college: SeoDirectoryCollegeRow): string | null {
  const hasHostelFee = college.courses.some(
    (c) => typeof c.hostelFeesYearlyInr === "number" && c.hostelFeesYearlyInr > 0,
  );
  if (hasHostelFee) {
    const minHostel = Math.min(
      ...college.courses
        .map((c) => c.hostelFeesYearlyInr)
        .filter((v): v is number => typeof v === "number" && v > 0),
    );
    return `Available (${formatInr(minHostel)}/yr)`;
  }
  if (
    college.hostelInfo &&
    college.hostelInfo.trim().length > 0 &&
    !/AI-generated guidance|existing workbook|not independently verified/i.test(
      college.hostelInfo,
    )
  ) {
    return "Available";
  }
  return null;
}

export default async function SeoDirectoryPage({ params }: SeoDirectoryPageProps) {
  const { seoSlug } = await params;
  const result = await getSeoDirectoryPageData(seoSlug);

  if (!result) {
    notFound();
  }
  if ("redirectTo" in result) {
    permanentRedirect(result.redirectTo);
  }

  const {
    parsed,
    locationLabel,
    stateName,
    stateSlug,
    altName,
    h1,
    introParagraphs,
    colleges,
    lastUpdated,
    admissionSteps,
    eligibility,
    faqs,
    relatedCourseLinks,
    nearbyPlaceLinks,
    stateHubLink,
    crossLinkBhubaneswarOrKhordha,
  } = result;

  const breadcrumbs = [
    { label: "Colleges", href: "/colleges" },
    ...(parsed.kind === "place" && stateHubLink
      ? [{ label: stateName, href: stateHubLink.href }]
      : []),
    ...(parsed.course && parsed.kind === "place"
      ? [{ label: locationLabel, href: `/colleges-in-${parsed.locationSlug}` }]
      : []),
    ...(parsed.course && parsed.kind === "state"
      ? [{ label: stateName, href: `/colleges-in-${stateSlug}` }]
      : []),
    { label: h1 },
  ];

  // Check which optional table columns actually have recorded data (hide completely empty columns)
  const tableRows = colleges.map((c) => {
    const relCourse = getRelevantCourse(c, parsed.course?.pattern);
    const feeVal = relCourse?.totalFeesInr ?? relCourse?.firstYearFeesInr ?? null;
    const feeLabel =
      feeVal != null
        ? relCourse?.totalFeesInr != null
          ? formatInr(feeVal)
          : `${formatInr(feeVal)}/yr`
        : null;
    const approvalList = Array.isArray(c.approvedBy)
      ? c.approvedBy.map((a) => a.trim()).filter(Boolean)
      : [];
    const approval =
      approvalList.length > 0
        ? approvalList.join(", ")
        : c.naacGrade
          ? `NAAC ${c.naacGrade}`
          : null;
    const entrance =
      relCourse?.acceptedExamSlugs?.length
        ? relCourse.acceptedExamSlugs.map((e) => e.toUpperCase()).join(", ")
        : parsed.course
          ? stateName === "Odisha"
            ? parsed.course.odishaEntrance
            : stateName === "Bihar"
              ? parsed.course.biharEntrance
              : parsed.course.defaultEntrance
          : null;
    const hostel = getHostelLabel(c);

    return {
      college: c,
      relCourse,
      type: collegeOwnershipLabel(c.ownershipType),
      approval,
      feeLabel,
      entrance,
      hostel,
    };
  });

  const hasApprovalCol = tableRows.some((r) => Boolean(r.approval));
  const hasFeeCol = tableRows.some((r) => Boolean(r.feeLabel));
  const hasEntranceCol = tableRows.some((r) => Boolean(r.entrance));
  const hasHostelCol = tableRows.some((r) => Boolean(r.hostel));

  const lastUpdatedLabel = lastUpdated.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-8 sm:space-y-10">
      <JsonLdScript
        data={generateBreadcrumbJsonLd(
          breadcrumbs.map((b) => ({
            name: b.label,
            url: b.href || `/${parsed.canonicalSlug}`,
          })),
        )}
      />
      <JsonLdScript
        data={generateItemListJsonLd({
          name: h1,
          url: `/${parsed.canonicalSlug}`,
          items: colleges.map((c) => ({
            name: c.name,
            url: `/college/${c.slug}`,
          })),
        })}
      />
      <JsonLdScript data={generateFaqJsonLd(faqs)} />

      <Breadcrumbs items={breadcrumbs} />

      {/* Header + Factual Intro */}
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-[#1a3068] border border-blue-200 px-2.5 py-0.5 font-bold">
            <MapPin className="w-3 h-3 text-[#C41E1E]" />
            {parsed.kind === "place" ? `${locationLabel}, ${stateName}` : stateName}
            {altName ? ` (${altName})` : ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5">
            <Building2 className="w-3 h-3" />
            {colleges.length} Listed Colleges
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Calendar className="w-3 h-3" />
            Updated {lastUpdatedLabel}
          </span>
        </div>

        <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-snug">
          {h1}
        </h1>

        <div className="space-y-2 max-w-4xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {introParagraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {crossLinkBhubaneswarOrKhordha && (
          <div className="pt-1">
            <Link
              href={crossLinkBhubaneswarOrKhordha.href}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a3068] hover:underline"
            >
              <span>{crossLinkBhubaneswarOrKhordha.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </header>

      {/* Factual Comparison Table (missing fields intentionally omitted, never "N/A") */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
            {h1}: Quick Comparison Table
          </h2>
          <Link
            href={`/colleges?state=${encodeURIComponent(stateName)}${parsed.kind === "place" ? `&district=${encodeURIComponent(locationLabel)}` : ""}`}
            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>Filter in Full Directory</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-card shadow-xs">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="py-3 px-3 sm:px-4 font-bold">College Name</th>
                <th className="py-3 px-3 font-bold">Type</th>
                {hasApprovalCol && <th className="py-3 px-3 font-bold">Approval</th>}
                {hasFeeCol && <th className="py-3 px-3 font-bold">Fees</th>}
                {hasEntranceCol && <th className="py-3 px-3 font-bold">Entrance Route</th>}
                {hasHostelCol && <th className="py-3 px-3 font-bold">Hostel</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {tableRows.map((row) => (
                <tr
                  key={row.college.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30 transition-colors"
                >
                  <td className="py-3 px-3 sm:px-4 font-semibold text-foreground min-w-[200px]">
                    <Link
                      href={`/college/${row.college.slug}`}
                      className="text-[#1a3068] dark:text-blue-400 hover:underline font-bold"
                    >
                      {row.college.name}
                    </Link>
                    <span className="block text-[11px] text-muted-foreground font-normal">
                      {row.college.city}, {row.college.state}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                    {row.type}
                  </td>
                  {hasApprovalCol && (
                    <td className="py-3 px-3 text-muted-foreground">
                      {row.approval || ""}
                    </td>
                  )}
                  {hasFeeCol && (
                    <td className="py-3 px-3 font-semibold text-foreground whitespace-nowrap">
                      {row.feeLabel || ""}
                    </td>
                  )}
                  {hasEntranceCol && (
                    <td className="py-3 px-3 text-muted-foreground min-w-[150px]">
                      {row.entrance || ""}
                    </td>
                  )}
                  {hasHostelCol && (
                    <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                      {row.hostel || ""}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* College Cards Grid */}
      <section className="space-y-4">
        <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
          Explore {colleges.length} {h1}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {colleges.map((c) => {
            const relCourse = getRelevantCourse(c, parsed.course?.pattern);
            return (
              <CollegeCard
                key={c.id}
                compactMobile
                hideCompareShowRating
                college={{
                  id: c.id,
                  slug: c.slug,
                  name: c.name,
                  shortName: c.shortName,
                  logoUrl: c.logoUrl,
                  coverImageUrl: c.coverImageUrl,
                  brochurePdfUrl: c.brochurePdfUrl,
                  city: c.city,
                  state: c.state,
                  estYear: c.estYear,
                  ownershipType: c.ownershipType,
                  naacGrade: c.naacGrade,
                  nirfRank: c.nirfRank,
                  ratingOverall: c.ratingOverall,
                  reviewCount: c.reviewCount,
                  featuredCourse: relCourse
                    ? {
                        degree: relCourse.course.degree,
                        stream: relCourse.course.stream,
                        specialization: relCourse.specialization,
                        totalFeesInr: relCourse.totalFeesInr,
                      }
                    : null,
                  latestPlacement: c.placements[0] || null,
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Admission Steps & Eligibility */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-slate-200 dark:border-slate-800 pt-7">
        <div className="space-y-3">
          <h2 className="text-base sm:text-xl font-extrabold text-foreground flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#1a3068]" />
            <span>Admission Process for {h1} (2027)</span>
          </h2>
          <ol className="space-y-2.5 text-xs sm:text-sm text-foreground/90 list-decimal pl-5 leading-relaxed">
            {admissionSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="space-y-3">
          <h2 className="text-base sm:text-xl font-extrabold text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Eligibility Criteria</span>
          </h2>
          <ul className="space-y-2.5 text-xs sm:text-sm text-foreground/90 leading-relaxed">
            {eligibility.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-7">
        <h2 className="text-base sm:text-xl font-extrabold text-foreground flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#1a3068]" />
          <span>Frequently Asked Questions</span>
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {faqs.map((faq, idx) => (
            <details key={idx} open={idx === 0} className="group py-3.5">
              <summary className="cursor-pointer font-bold text-xs sm:text-sm text-foreground list-none flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 transition-transform group-open:rotate-90" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Internal Links: Related Courses & Nearby Places (ONLY live >= 3 pages) */}
      {(relatedCourseLinks.length > 0 || nearbyPlaceLinks.length > 0 || stateHubLink) && (
        <section className="space-y-5 border-t border-slate-200 dark:border-slate-800 pt-7">
          {relatedCourseLinks.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm sm:text-base font-extrabold text-foreground">
                Explore Other Courses in {locationLabel}
              </h2>
              <div className="flex flex-wrap gap-2">
                {relatedCourseLinks.map((lnk) => (
                  <Link
                    key={lnk.href}
                    href={lnk.href}
                    className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-card hover:border-[#1a3068] hover:text-[#1a3068] text-xs font-semibold transition-colors"
                  >
                    {lnk.label} ({lnk.count})
                  </Link>
                ))}
              </div>
            </div>
          )}

          {(nearbyPlaceLinks.length > 0 || stateHubLink) && (
            <div className="space-y-2.5">
              <h2 className="text-sm sm:text-base font-extrabold text-foreground">
                Nearby &amp; State College Directories
              </h2>
              <div className="flex flex-wrap gap-2">
                {stateHubLink && (
                  <Link
                    href={stateHubLink.href}
                    className="px-3 py-1.5 rounded-full border border-[#1a3068] bg-blue-50 text-[#1a3068] text-xs font-bold hover:bg-[#1a3068] hover:text-white transition-colors"
                  >
                    {stateHubLink.label}
                  </Link>
                )}
                {nearbyPlaceLinks.map((lnk) => (
                  <Link
                    key={lnk.href}
                    href={lnk.href}
                    className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-card hover:border-[#1a3068] hover:text-[#1a3068] text-xs font-semibold transition-colors"
                  >
                    {lnk.label} ({lnk.count})
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Transparency Footer Note */}
      <footer className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 px-4 py-3 text-[11px] sm:text-xs text-muted-foreground flex items-start gap-2">
        <Info className="w-4 h-4 text-[#1a3068] shrink-0 mt-0.5" />
        <p>
          <strong>Admission Here</strong> is a private educational information website. All college listings, fee figures, and admission details are compiled from recorded institutional sources and last updated on{" "}
          <strong>{lastUpdatedLabel}</strong>. Always confirm final 2027 dates, seat matrices, and fees on official counselling portals (OJEE, JoSAA, DMET, SAMS, BCECEB).
        </p>
      </footer>
    </div>
  );
}
