import { isCollegeOwnershipType } from "@/lib/college-ownership";
import { programKey } from "@/lib/college-programs";
import { db } from "@/lib/db";
import { CollegeCard } from "@/components/public/CollegeCard";
import { FacetedFilterSidebar } from "@/components/public/FacetedFilterSidebar";
import { PublicCollegesSearchBar } from "@/components/public/PublicCollegesSearchBar";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { generateBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { Building2 } from "lucide-react";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { findNavbarFilter } from "@/lib/custom-navbar-filters";
import { NAVBAR_FILTERS, defaultNavbarFilter } from "@/lib/navbar-filters";
import { getPublicMostSearchedCardBySlug } from "@/lib/most-searched";
import { getLiveSeoDirectoryPages, PLACE_SLUG_ALIASES, slugifyPlace } from "@/lib/seo-directory";
import Link from "next/link";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface CollegesPageProps {
  params: Promise<{ filters?: string[] }>;
  searchParams: Promise<{
    q?: string;
    stream?: string;
    course?: string;
    level?: string;
    state?: string;
    district?: string;
    ownership?: string;
    maxFees?: string;
    page?: string;
    navFilter?: string;
    collection?: string;
  }>;
}

export async function generateMetadata({ params, searchParams }: CollegesPageProps) {
  const { filters = [] } = await params;
  const sParams = await searchParams;
  const query = sParams.q?.trim() || "";
  const [selectedFilter, selectedCollection] = await Promise.all([
    findNavbarFilter(sParams.navFilter),
    sParams.collection ? getPublicMostSearchedCardBySlug(sParams.collection) : Promise.resolve(null),
  ]);

  let title = "Top Colleges in India 2027";
  let description =
    "Explore, compare and filter verified Indian colleges by NIRF rankings, cutoffs, tuition fees, and placements.";

  if (selectedCollection) {
    title = selectedCollection.title;
    description = selectedCollection.description;
  } else if (query) {
    title = `Search results for ${query}`;
    description = `Find colleges matching ${query}, with fees, rankings, and placement records.`;
  } else if (filters.length > 0) {
    const filterText = filters.join(" ").replace(/-/g, " ");
    title = `Top ${filterText.toUpperCase()} Colleges in India`;
    description = `Find the best ${filterText} colleges in India with verified cutoff ranks, total fees, and official NIRF rankings.`;
  } else if (sParams.stream || sParams.state) {
    const parts = [sParams.stream, sParams.state ? `in ${sParams.state}` : ""].filter(Boolean);
    title = `Top ${parts.join(" ")} Colleges`;
  }

  // Point filter URLs like ?state=Odisha or ?district=Bhubaneswar to their matching live static SEO page canonical when one exists
  let matchedSeoCanonical: string | null = null;
  if (!selectedCollection && !selectedFilter && !query && filters.length === 0) {
    const rawPlace = sParams.district?.trim() || "";
    const rawState = sParams.state?.trim() || "";
    const placeSlug = rawPlace ? (PLACE_SLUG_ALIASES[slugifyPlace(rawPlace)] || slugifyPlace(rawPlace)) : "";
    const stateSlug = rawState ? slugifyPlace(rawState) : "";
    const streamRaw = (sParams.stream || sParams.course || "").trim().toLowerCase();
    const courseSlug =
      /b\.?tech|engineering/.test(streamRaw) ? "btech"
      : /bsc.?nursing/.test(streamRaw) ? "bsc-nursing"
      : /\bgnm\b/.test(streamRaw) ? "gnm"
      : /\banm\b/.test(streamRaw) ? "anm"
      : /nursing/.test(streamRaw) ? "nursing"
      : /pharm/.test(streamRaw) ? "pharmacy"
      : /diploma|polytechnic/.test(streamRaw) ? "diploma"
      : /\bbca\b/.test(streamRaw) ? "bca"
      : /\bmba\b|management/.test(streamRaw) ? "mba"
      : /\bmca\b/.test(streamRaw) ? "mca"
      : "";

    const targetLoc = placeSlug || stateSlug;
    if (targetLoc) {
      const candidateHref = courseSlug ? `/${courseSlug}-colleges-in-${targetLoc}` : `/colleges-in-${targetLoc}`;
      const livePages = await getLiveSeoDirectoryPages();
      if (livePages.some((p) => p.href === candidateHref)) {
        matchedSeoCanonical = candidateHref;
      }
    }
  }

  return constructSeoMetadata({
    title: selectedCollection?.title || selectedFilter?.label || title,
    description: selectedCollection
      ? selectedCollection.description
      : selectedFilter?.custom
        ? `Explore ${selectedFilter.label}: compare available colleges, courses, fees and admission information.`
        : description,
    canonicalPath: matchedSeoCanonical
      ? matchedSeoCanonical
      : selectedCollection
        ? `/colleges?collection=${encodeURIComponent(selectedCollection.slug)}`
        : selectedFilter?.custom
          ? selectedFilter.href
          : filters.length > 0
            ? `/colleges/${filters.join("/")}${selectedFilter ? `?navFilter=${encodeURIComponent(selectedFilter.id)}` : ""}`
            : `/colleges${selectedFilter ? `?navFilter=${encodeURIComponent(selectedFilter.id)}` : ""}`,
  });
}

export default async function CollegesDirectoryPage({
  params,
  searchParams,
}: CollegesPageProps) {
  const { filters = [] } = await params;
  const sParams = await searchParams;
  const [selectedFilter, selectedCollection] = await Promise.all([
    findNavbarFilter(sParams.navFilter),
    sParams.collection ? getPublicMostSearchedCardBySlug(sParams.collection) : Promise.resolve(null),
  ]);
  const filterUrl = selectedFilter ? new URL(selectedFilter.href, "https://local.invalid") : null;
  const query = sParams.q?.trim() || filterUrl?.searchParams.get("q") || "";
  if (sParams.navFilter && !selectedFilter) notFound();
  if (sParams.collection && !selectedCollection) notFound();

  // If a single slug parameter is passed, check if it matches a college profile directly (e.g. /colleges/nit-rourkela)
  if (filters.length === 1) {
    const slugQuery = filters[0].toLowerCase();
    const collegeMatch = await db.college.findUnique({
      where: { slug: slugQuery },
      select: { slug: true },
    });
    if (collegeMatch) {
      redirect(`/college/${collegeMatch.slug}`);
    }
  }

  // Determine stream and state from URL path segments or query parameters
  let targetStream = sParams.stream || sParams.course || "";
  let targetState = sParams.state || "";
  const targetDistrict = sParams.district?.trim() || "";
  let targetLevel = sParams.level || "";

  if (filters.length === 1) {
    targetStream = filters[0];
  } else if (filters.length >= 2) {
    targetStream = filters[0];
    targetState = filters[1].replace(/-/g, " ");
  }

  if (filters.length === 0 && filterUrl && !selectedFilter?.custom) {
    const baseFilters = filterUrl.pathname.split("/").slice(2);
    targetStream = sParams.stream || sParams.course || baseFilters[0] || "";
    targetState = sParams.state || baseFilters[1]?.replace(/-/g, " ") || filterUrl.searchParams.get("state") || "";
  }

  // A programme named in a search should open that programme's college profile.
  if (!targetStream) {
    const degree = query.match(/\b(mca|mba|bba|bca|mbbs|diploma)\b/i)?.[1];
    const discipline = query.match(/\b(engineering|management|medical)\b/i)?.[1];
    targetStream = degree || discipline || "";
  }

  // Build Prisma Where Clause
  const whereClause: Prisma.CollegeWhereInput = {
    isPublished: true,
    ...(selectedCollection ? { slug: { in: selectedCollection.collegeSlugs } } : {}),
  };

  if (query) {
    whereClause.AND = query.split(/\s+/).filter(term => !/^(best|top|college|colleges|in)$/i.test(term)).map((term) => ({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { shortName: { contains: term, mode: "insensitive" } },
        { city: { contains: term, mode: "insensitive" } },
        { state: { contains: term, mode: "insensitive" } },
        { courses: { some: { OR: [
          { specialization: { contains: term, mode: "insensitive" } },
          { course: { OR: [
            { fullName: { contains: term, mode: "insensitive" } },
            { stream: { contains: term, mode: "insensitive" } },
            { degree: { contains: term, mode: "insensitive" } },
            { slug: { contains: term, mode: "insensitive" } },
          ] } },
        ] } } },
      ],
    }));
  }

  if (targetState) {
    whereClause.state = { contains: targetState, mode: "insensitive" };
  }

  const districtFilterClause: Prisma.CollegeWhereInput | undefined = targetDistrict
    ? {
        OR: [
          { district: { equals: targetDistrict, mode: "insensitive" } },
          {
            AND: [
              { OR: [{ district: null }, { district: "" }] },
              { city: { equals: targetDistrict, mode: "insensitive" } },
            ],
          },
        ],
      }
    : undefined;

  if (districtFilterClause) {
    whereClause.AND = [
      ...(Array.isArray(whereClause.AND) ? whereClause.AND : whereClause.AND ? [whereClause.AND] : []),
      districtFilterClause,
    ];
  }

  if (sParams.ownership && isCollegeOwnershipType(sParams.ownership)) {
    whereClause.ownershipType = sParams.ownership;
  }

  if (targetStream || targetLevel) {
    const streamName = ({ "b-tech": "B.Tech", mba: "MBA", mca: "MCA", bba: "BBA", bca: "BCA", diploma: "Diploma", mbbs: "MBBS" } as Record<string, string>)[targetStream] || targetStream.replace(/-/g, " ");
    whereClause.courses = {
      some: {
        course: {
          AND: [
            targetLevel ? { level: { equals: targetLevel, mode: "insensitive" } } : {},
            targetStream
              ? {
                  OR: [
                    { stream: { contains: streamName, mode: "insensitive" } },
                    { degree: { contains: streamName, mode: "insensitive" } },
                    { slug: { contains: targetStream, mode: "insensitive" } },
                  ],
                }
              : {},
          ],
        },
      },
    };
  }

  if (selectedFilter?.specialization) {
    whereClause.courses = { some: {
      ...(whereClause.courses?.some || {}),
      specialization: { contains: selectedFilter.specialization, mode: "insensitive" },
    } };
  }

  if (sParams.maxFees) {
    const maxFee = parseInt(sParams.maxFees, 10);
    whereClause.courses = {
      ...(whereClause.courses || {}),
      some: {
        ...(whereClause.courses?.some || {}),
        totalFeesInr: { lte: maxFee },
      },
    };
  }

  let directoryWhere = whereClause;
  if (selectedFilter) {
    const intrinsicQuery = new URL(selectedFilter.href, "https://local.invalid").searchParams.get("q") || "";
    const legacySections = ["featured", "column_1", "column_2", "column_3"].filter(section => defaultNavbarFilter(selectedFilter.category, section)?.id === selectedFilter.id);
    const assigned: Prisma.CollegeWhereInput = {
      isPublished: true,
      showInNavbar: true,
      OR: [
        { navbarFilter: selectedFilter.id },
        { navbarFilter: null, navbarCategory: selectedFilter.category, navbarSection: { in: legacySections } },
      ],
      ...(targetState ? { state: whereClause.state } : {}),
      ...(districtFilterClause ? { AND: [districtFilterClause] } : {}),
      ownershipType: whereClause.ownershipType,
      ...(query && query !== intrinsicQuery ? { AND: whereClause.AND } : {}),
      ...(sParams.maxFees || sParams.level ? { courses: { some: {
        ...(sParams.maxFees ? { totalFeesInr: { lte: parseInt(sParams.maxFees, 10) } } : {}),
        ...(sParams.level ? { course: { level: { equals: sParams.level, mode: "insensitive" } } } : {}),
      } } } : {}),
    };
    directoryWhere = selectedFilter.custom ? { AND: [whereClause, { showInNavbar: true, navbarFilter: selectedFilter.id }] } : { isPublished: true, OR: [whereClause, assigned] };
  }

  if (targetStream && /^(engineering|management|medical|computer applications|computer-applications|mca|mba|bba|bca|diploma|b-tech|mbbs)$/i.test(targetStream)) {
    directoryWhere = { AND: [directoryWhere, { courses: whereClause.courses }] };
  }

  const [colleges, streamRows, locationRows] = await Promise.all([
    db.college.findMany({
      where: directoryWhere,
      orderBy: [{ nirfRank: "asc" }, { ratingOverall: "desc" }, { name: "asc" }, { id: "asc" }],
      include: {
        courses: {
          where: whereClause.courses?.some,
          include: { course: true },
          orderBy: { totalFeesInr: "asc" },
          take: 1,
        },
        placements: {
          take: 1,
          orderBy: { batchYear: "desc" },
        },
      },
    }),
    db.course.findMany({
      where: { offerings: { some: { college: { isPublished: true } } } },
      select: { stream: true },
      distinct: ["stream"],
      orderBy: { stream: "asc" },
    }),
    db.college.findMany({
      where: { isPublished: true },
      select: { state: true, district: true, city: true },
      orderBy: { state: "asc" },
    }),
  ]);
  const availableStreams = streamRows.map((r) => r.stream).filter(Boolean);
  if (selectedCollection && selectedCollection.collegeSlugs.length > 0) {
    const orderMap = new Map(selectedCollection.collegeSlugs.map((slug, idx) => [slug, idx]));
    colleges.sort((a, b) => (orderMap.get(a.slug) ?? 999) - (orderMap.get(b.slug) ?? 999));
  }
  const availableStates = Array.from(new Set(locationRows.map((r) => r.state.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  );
  const locations = locationRows
    .map((r) => ({ state: r.state.trim(), district: (r.district?.trim() || r.city?.trim() || "") }))
    .filter((l) => l.state && l.district);

  const breadcrumbs = [
    { label: "Colleges", href: "/colleges" },
    ...(selectedCollection ? [{ label: selectedCollection.title, href: `/colleges?collection=${encodeURIComponent(selectedCollection.slug)}` }] : []),
    ...(selectedFilter?.custom ? [{ label: selectedFilter.label, href: selectedFilter.href }] : []),
    ...(targetStream ? [{ label: targetStream, href: `/colleges/${targetStream}` }] : []),
    ...(targetState ? [{ label: targetState }] : []),
    ...(targetDistrict ? [{ label: targetDistrict }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <JsonLdScript
        data={generateBreadcrumbJsonLd(
          breadcrumbs.map((b) => ({ name: b.label, url: b.href || "/colleges" }))
        )}
      />

      <Breadcrumbs items={breadcrumbs} />

      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground capitalize">
            {selectedCollection ? selectedCollection.title : selectedFilter && (!query || query === new URL(selectedFilter.href, "https://local.invalid").searchParams.get("q")) ? selectedFilter.label : query ? `Search results for “${query}”` : targetStream ? `Top ${targetStream} Colleges` : "Discover Top Colleges in India"}{" "}
            {targetDistrict && targetState ? `in ${targetDistrict}, ${targetState}` : targetDistrict ? `in ${targetDistrict}` : targetState ? `in ${targetState}` : ""}
          </h1>
          {selectedCollection && (
            <Link
              href="/colleges"
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              View All Colleges
            </Link>
          )}
        </div>
        {selectedCollection ? (
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {selectedCollection.description}
          </p>
        ) : (
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Showing {colleges.length} published {colleges.length === 1 ? "college" : "colleges"}.
          </p>
        )}
      </div>

      <div className={selectedCollection ? "space-y-6" : "flex flex-col lg:flex-row gap-8 items-start"}>
        {/* Faceted Sidebar (hidden for curated Most Searched collection pages) */}
        {!selectedCollection && (
          <Suspense fallback={<div className="w-full lg:w-64 h-96 bg-muted/20 animate-pulse rounded-xl" />}>
            <FacetedFilterSidebar
              availableStreams={availableStreams}
              availableStates={availableStates}
              locations={locations}
              initialState={targetState}
            />
          </Suspense>
        )}

        {/* Results Grid */}
        <div className={selectedCollection ? "w-full min-w-0" : "flex-1 min-w-0"}>
          <Suspense fallback={null}>
            <PublicCollegesSearchBar
              locations={locations}
              initialQuery={query}
              initialState={targetState}
              initialDistrict={targetDistrict}
              pathStream={filters.length > 0 ? targetStream : ""}
              hideLocationFilters={Boolean(selectedCollection)}
            />
          </Suspense>
          {colleges.length > 0 ? (
            <div className={selectedCollection ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6" : "grid grid-cols-1 md:grid-cols-2 gap-5"}>
              {colleges.map((c) => (
                <CollegeCard
                  key={c.id}
                  compactMobile={Boolean(selectedCollection)}
                  hideCompareShowRating={Boolean(selectedCollection)}
                  college={{
                    id: c.id,
                    slug: c.slug,
                    programKey: targetStream && c.courses[0] ? programKey(c.courses[0].course.degree) : undefined,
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
                    featuredCourse: c.courses[0]
                      ? {
                          degree: c.courses[0].course.degree,
                          stream: c.courses[0].course.stream,
                          specialization: c.courses[0].specialization,
                          totalFeesInr: c.courses[0].totalFeesInr,
                        }
                      : null,
                    latestPlacement: targetStream ? null : c.placements[0] || null,
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="bg-card border rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">No matching colleges found</h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  Try clearing some filter criteria (such as max tuition fee or state) to see more institutions.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
