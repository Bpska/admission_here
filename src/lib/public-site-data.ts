import { cache } from "react";
import { db } from "@/lib/db";
import { programKey } from "@/lib/college-programs";
import { getCustomNavbarFilters } from "@/lib/custom-navbar-filters";
import { CATEGORIES, type NavCategory, type SubItem } from "@/lib/navbar-items";
import { NAVBAR_FILTERS, defaultNavbarFilter, navbarFilterHref, type NavbarFilterOption } from "@/lib/navbar-filters";

export interface PublicExamSummary {
  slug: string;
  name: string;
  conductingBody: string;
  stream: string;
}

export interface PublicFooterData {
  programs: { label: string; href: string }[];
  states: { label: string; href: string }[];
  exams: PublicExamSummary[];
  firstExamSlug: string | null;
  comparePair: string | null;
  hasBlogs: boolean;
  hasColleges: boolean;
}

export interface PublicSiteData {
  categories: NavCategory[];
  exams: PublicExamSummary[];
  footer: PublicFooterData;
}

const STREAM_ALIAS: Record<string, string> = {
  "b-tech": "B.Tech",
  mba: "MBA",
  mca: "MCA",
  bba: "BBA",
  bca: "BCA",
  diploma: "Diploma",
  mbbs: "MBBS",
};

function collegeMatchesItemHref(
  colleges: Array<{
    slug: string;
    name: string;
    shortName: string | null;
    state: string;
    ownershipType: string;
    showInNavbar: boolean;
    navbarCategory: string | null;
    navbarSection: string;
    navbarFilter: string | null;
    courses: Array<{
      specialization: string;
      course: { stream: string; degree: string; fullName: string; slug: string };
    }>;
  }>,
  categoryKey: string,
  columnIndex: number,
  item: SubItem,
): boolean {
  if (colleges.length === 0) return false;

  const filterObj = NAVBAR_FILTERS.find(
    (f) => f.category === categoryKey && f.section === `column_${columnIndex + 1}` && f.label === item.label,
  );
  const url = new URL(item.href, "https://local.invalid");
  const pathParts = url.pathname.split("/").filter(Boolean); // e.g. ["colleges", "b-tech", "odisha"]
  const pathStream = pathParts[1] || "";
  const pathState = pathParts[2] ? pathParts[2].replace(/-/g, " ") : "";
  const queryText = url.searchParams.get("q")?.trim().toLowerCase() || "";
  const queryState = (url.searchParams.get("state") || pathState).trim().toLowerCase();
  const ownership = url.searchParams.get("ownership")?.trim() || "";
  const specFilter = filterObj?.specialization?.toLowerCase() || "";

  // Check if any published college is explicitly pinned to this navbar filter
  if (filterObj) {
    const legacySections = ["featured", "column_1", "column_2", "column_3"].filter(
      (sec) => defaultNavbarFilter(categoryKey, sec)?.id === filterObj.id,
    );
    const hasPinned = colleges.some(
      (c) =>
        c.showInNavbar &&
        (c.navbarFilter === filterObj.id ||
          (c.navbarFilter === null && c.navbarCategory === categoryKey && legacySections.includes(c.navbarSection))),
    );
    if (hasPinned) return true;
  }

  // Generic directory link without filters
  if (!pathStream && !queryText && !queryState && !ownership && !specFilter) {
    return colleges.length > 0;
  }

  return colleges.some((c) => {
    if (queryState && !c.state.toLowerCase().includes(queryState)) return false;
    if (ownership && c.ownershipType !== ownership) return false;
    if (pathStream) {
      const normalized = (STREAM_ALIAS[pathStream] || pathStream.replace(/-/g, " ")).toLowerCase();
      const hasCourse = c.courses.some(
        (cc) =>
          cc.course.stream.toLowerCase().includes(normalized) ||
          cc.course.degree.toLowerCase().includes(normalized) ||
          cc.course.slug.toLowerCase().includes(pathStream.toLowerCase()),
      );
      if (!hasCourse) return false;
    }
    if (specFilter) {
      const hasSpec = c.courses.some((cc) => cc.specialization.toLowerCase().includes(specFilter));
      if (!hasSpec) return false;
    }
    if (queryText) {
      const terms = queryText.split(/\s+/).filter(Boolean);
      const matchesAllTerms = terms.every(
        (term) =>
          c.name.toLowerCase().includes(term) ||
          (c.shortName && c.shortName.toLowerCase().includes(term)) ||
          c.state.toLowerCase().includes(term) ||
          c.courses.some(
            (cc) =>
              cc.specialization.toLowerCase().includes(term) ||
              cc.course.fullName.toLowerCase().includes(term) ||
              cc.course.stream.toLowerCase().includes(term) ||
              cc.course.degree.toLowerCase().includes(term) ||
              cc.course.slug.toLowerCase().includes(term),
          ),
      );
      if (!matchesAllTerms) return false;
    }
    return true;
  });
}

export const getPublicSiteData = cache(async function getPublicSiteData(): Promise<PublicSiteData> {
  const exams = await db.exam.findMany({
    orderBy: [{ examDate: "asc" }, { name: "asc" }],
    select: { slug: true, name: true, conductingBody: true, stream: true },
  });
  const colleges = await db.college.findMany({
    where: { isPublished: true },
    orderBy: [{ nirfRank: "asc" }, { ratingOverall: "desc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      shortName: true,
      state: true,
      ownershipType: true,
      showInNavbar: true,
      navbarCategory: true,
      navbarSection: true,
      navbarFilter: true,
      courses: {
        select: {
          specialization: true,
          course: { select: { stream: true, degree: true, fullName: true, slug: true } },
        },
      },
    },
  });
  const [blogCount, customFilters] = await Promise.all([
    db.blogPost.count({ where: { status: "PUBLISHED", showOnWebsiteBlog: true } }),
    getCustomNavbarFilters(true),
  ]);

  const examSlugs = new Set(exams.map((e) => e.slug));
  const hasBlogs = blogCount > 0;
  const comparePair = colleges.length >= 2 ? `${colleges[0].slug}-vs-${colleges[1].slug}` : null;

  const categories: NavCategory[] = CATEGORIES.map((category) => {
    const columns = category.columns
      .map((column, colIdx) => {
        const filteredBuiltIn: SubItem[] = [];
        for (const item of column.items) {
          if (item.href.startsWith("/exams/")) {
            const slug = item.href.slice("/exams/".length).split("?")[0];
            if (!examSlugs.has(slug)) continue;
            filteredBuiltIn.push(item);
          } else if (item.href.startsWith("/college-predictor/")) {
            const slug = item.href.slice("/college-predictor/".length).split("?")[0];
            if (!examSlugs.has(slug)) continue;
            filteredBuiltIn.push(item);
          } else if (item.href === "/blog" || item.href.startsWith("/blog/")) {
            if (!hasBlogs) continue;
            filteredBuiltIn.push(item);
          } else if (item.href === "/compare") {
            if (!comparePair) continue;
            filteredBuiltIn.push({ ...item, href: `/compare/${comparePair}` });
          } else if (item.href === "/colleges" || item.href.startsWith("/colleges/") || item.href.startsWith("/colleges?")) {
            if (!collegeMatchesItemHref(colleges, category.key, colIdx, item)) continue;
            filteredBuiltIn.push({ ...item, href: navbarFilterHref(category.key, colIdx, item) });
          } else {
            // Links like /login remain valid only if colleges exist or for counseling
            if (colleges.length === 0 && exams.length === 0 && !hasBlogs) continue;
            filteredBuiltIn.push(item);
          }
        }

        const customItems: SubItem[] = customFilters
          .filter((cf: NavbarFilterOption) => cf.category === category.key && cf.section === `column_${colIdx + 1}`)
          .map((cf: NavbarFilterOption) => ({ label: cf.label, href: cf.href }));

        return {
          ...column,
          items: [...filteredBuiltIn, ...customItems],
        };
      })
      .filter((col) => col.items.length > 0);

    return {
      ...category,
      columns,
    };
  }).filter((cat) => cat.columns.length > 0);

  // Build Footer data strictly from DB
  const programMap = new Map<string, { label: string; href: string }>();
  for (const c of colleges) {
    for (const cc of c.courses) {
      const key = programKey(cc.course.degree);
      if (!programMap.has(key)) {
        programMap.set(key, {
          label: `${cc.course.degree} (${cc.course.fullName})`,
          href: `/colleges/${key}`,
        });
      }
    }
  }

  const stateSet = Array.from(new Set(colleges.map((c) => c.state).filter(Boolean))).sort();

  return {
    categories,
    exams,
    footer: {
      programs: Array.from(programMap.values()).slice(0, 10),
      states: stateSet.slice(0, 8).map((st) => ({
        label: `Colleges in ${st}`,
        href: `/colleges?state=${encodeURIComponent(st)}`,
      })),
      exams: exams.slice(0, 9),
      firstExamSlug: exams[0]?.slug || null,
      comparePair,
      hasBlogs,
      hasColleges: colleges.length > 0,
    },
  };
});
