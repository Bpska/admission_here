import { db } from "@/lib/db";

export const MIN_COLLEGES_FOR_SEO_PAGE = 3;

export type SeoCourseSlug =
  | "btech"
  | "nursing"
  | "gnm"
  | "anm"
  | "bsc-nursing"
  | "pharmacy"
  | "diploma"
  | "bca"
  | "mba"
  | "mca";

export interface SeoCourseConfig {
  slug: SeoCourseSlug;
  label: string;
  shortLabel: string;
  pattern: RegExp;
  defaultEntrance: string;
  odishaEntrance: string;
  biharEntrance: string;
  eligibility: string[];
  admissionSteps: (placeLabel: string, stateName: string) => string[];
}

export const SEO_COURSES: Record<SeoCourseSlug, SeoCourseConfig> = {
  btech: {
    slug: "btech",
    label: "B.Tech",
    shortLabel: "B.Tech Engineering",
    pattern: /b\.?\s*tech|b\.?\s*e\b|bachelor of technology/i,
    defaultEntrance: "JEE Main / State CET",
    odishaEntrance: "JEE Main rank through OJEE counselling",
    biharEntrance: "JEE Main rank through UGEAC (BCECEB) counselling",
    eligibility: [
      "Passed Class 12 (+2 Science) with Physics and Mathematics as compulsory subjects, along with Chemistry, Computer Science, Electronics, IT, or Biology from a recognized board.",
      "Minimum aggregate percentage as prescribed by AICTE and the respective affiliating university (typically 45% for General and 40% for reserved categories).",
      "Diploma / B.Sc holders may apply for 2nd-year B.Tech Lateral Entry through the relevant state entrance examination (such as OJEE Lateral Entry in Odisha).",
    ],
    admissionSteps: (placeLabel, stateName) => {
      if (stateName === "Odisha") {
        return [
          "Appear for JEE Main — regular first-year B.Tech seats in Odisha (government and private colleges under BPUT and state universities) are filled on JEE Main rank through OJEE counselling.",
          "Register online on the official OJEE counselling portal, verify documents, and lock your preferred colleges and branches (CSE, AI & ML, Data Science, ECE, Electrical, Mechanical, Civil).",
          "Check seat allotment results round by round, pay the seat confirmation fee, and report to the allotted campus in " + placeLabel + " with original academic and category certificates.",
          "Candidates seeking Tuition Fee Waiver (TFW) or Bihar Student Credit Card (BSCC) support should confirm institutional eligibility during counselling and reporting.",
        ];
      }
      if (stateName === "Bihar") {
        return [
          "Appear for JEE Main to qualify for state-level engineering counselling.",
          "Register for UGEAC counselling conducted by BCECEB for government and participating engineering colleges in " + placeLabel + ".",
          "Complete choice filling, document verification, and seat allotment reporting within the official schedule.",
        ];
      }
      return [
        "Appear for JEE Main or the applicable state engineering entrance examination.",
        "Participate in centralized state or JoSAA/CSAB counselling and select preferred colleges and B.Tech branches in " + placeLabel + ".",
        "Complete document verification and fee submission at the allotted institution.",
      ];
    },
  },
  nursing: {
    slug: "nursing",
    label: "Nursing",
    shortLabel: "Nursing (B.Sc, GNM & ANM)",
    pattern: /nursing|\bgnm\b|\banm\b/i,
    defaultEntrance: "State Nursing Entrance / Merit",
    odishaEntrance: "Odisha State Nursing Selection / OJEE",
    biharEntrance: "BCECE / State Nursing Counselling",
    eligibility: [
      "For B.Sc Nursing: Passed Class 12 (+2 Science) with Physics, Chemistry, Biology (PCB), and English with minimum 45% aggregate (40% for SC/ST).",
      "For GNM: Passed Class 12 (+2) in Science, Arts, or Commerce with English (minimum 40% aggregate, subject to INC and state council norms).",
      "For ANM: Passed Class 12 (+2) in Arts or Science from a recognized board; minimum age 17 years as of 31 December of the admission year.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      `Verify that the nursing college in ${placeLabel} holds valid Indian Nursing Council (INC) / State Nursing Council approval for the current academic session.`,
      stateName === "Odisha"
        ? "Apply through the Directorate of Medical Education & Training (DMET) Odisha centralized nursing admission portal or applicable university admission process."
        : `Apply through the ${stateName} state nursing counselling portal (such as BCECE in Bihar) or the institution's notified admission schedule.`,
      "Submit Class 10/12 marksheets, medical fitness certificate, and category/domicile documents during counselling and merit list verification.",
      "Confirm tuition fee structure, clinical hospital attachment, and hostel availability before completing admission.",
    ],
  },
  gnm: {
    slug: "gnm",
    label: "GNM",
    shortLabel: "GNM Nursing",
    pattern: /\bgnm\b|general nursing/i,
    defaultEntrance: "State GNM Merit / Entrance",
    odishaEntrance: "DMET Odisha GNM Merit / Selection",
    biharEntrance: "BCECEB Diploma / GNM Selection",
    eligibility: [
      "Passed Class 12 (+2) with English and minimum 40% marks from a recognized board (Science, Arts, or Commerce streams eligible as per INC norms; Science preferred).",
      "Minimum age of 17 years and maximum age of 35 years as on 31 December of the admission year.",
      "Candidates must be medically fit; check individual institute norms for male/female seat intake.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      `Check the official ${stateName} GNM admission notification and verify INC / State Nursing Council recognition for schools in ${placeLabel}.`,
      "Register online, upload +2 marksheets and required certificates, and lock college preferences.",
      "Track the published GNM merit list and seat allotment rounds, then complete document verification and fee deposit at the allotted institute.",
    ],
  },
  anm: {
    slug: "anm",
    label: "ANM",
    shortLabel: "ANM Nursing",
    pattern: /\banm\b|auxiliary nurse/i,
    defaultEntrance: "State ANM Merit / Selection",
    odishaEntrance: "DMET Odisha ANM Merit / Selection",
    biharEntrance: "BCECEB ANM Counselling",
    eligibility: [
      "Passed Class 12 (+2) in Arts or Science from a recognized board (including NIOS as per INC guidelines).",
      "Minimum age 17 years and maximum age 35 years as on 31 December of the admission year.",
      "Medically fit as certified by a registered medical practitioner.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      `Apply via the official ${stateName} ANM admission portal once the 2027 notification is released.`,
      `Shortlist recognized ANM training centres in ${placeLabel} based on clinical exposure, fees, and hostel facilities.`,
      "Complete merit-based document verification and confirm seat allotment within the deadline.",
    ],
  },
  "bsc-nursing": {
    slug: "bsc-nursing",
    label: "B.Sc Nursing",
    shortLabel: "B.Sc Nursing",
    pattern: /b\.?\s*sc\.?\s*(post\s*basic\s*)?nursing/i,
    defaultEntrance: "State B.Sc Nursing Entrance / NEET",
    odishaEntrance: "DMET Odisha / State B.Sc Nursing Selection",
    biharEntrance: "BCECE B.Sc Nursing Entrance",
    eligibility: [
      "Passed Class 12 (+2 Science) with Physics, Chemistry, Biology (PCB), and English individually with at least 45% aggregate in PCB (40% for reserved categories).",
      "Minimum age 17 years on or before 31 December of the admission year.",
      "For Post Basic B.Sc Nursing: Completed GNM diploma and registered as RNRM with the State Nursing Council.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      `Register for the ${stateName} B.Sc Nursing admission entrance / counselling process as notified by the state medical education authority.`,
      `Compare B.Sc Nursing colleges in ${placeLabel} for INC/ONMRC approval, attached teaching hospital, and annual tuition + hostel fees.`,
      "Participate in online choice locking, attend document verification, and complete reporting at the allotted college.",
    ],
  },
  pharmacy: {
    slug: "pharmacy",
    label: "Pharmacy",
    shortLabel: "Pharmacy (B.Pharm & D.Pharm)",
    pattern: /pharm|b\.?\s*pharm|d\.?\s*pharm|m\.?\s*pharm/i,
    defaultEntrance: "State Pharmacy Entrance (OJEE / BCECE)",
    odishaEntrance: "OJEE Pharmacy Counselling",
    biharEntrance: "BCECE / State Pharmacy Counselling",
    eligibility: [
      "For B.Pharm: Passed Class 12 (+2 Science) with Physics and Chemistry along with Mathematics or Biology (PCM/PCB) from a recognized board.",
      "For D.Pharm: Passed Class 12 (+2 Science) with Physics, Chemistry, and Biology or Mathematics.",
      "D.Pharm holders are eligible for direct 2nd-year B.Pharm Lateral Entry via state entrance counselling.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      `Verify Pharmacy Council of India (PCI) approval for every B.Pharm / D.Pharm college you shortlist in ${placeLabel}.`,
      stateName === "Odisha"
        ? "Appear in OJEE Pharmacy (for B.Pharm) or apply via the DMET / Odisha State Board of Pharmacy portal (for D.Pharm)."
        : `Apply through the ${stateName} state pharmacy entrance and counselling portal.`,
      "Complete choice filling, document verification, and fee deposit at the allotted institution.",
    ],
  },
  diploma: {
    slug: "diploma",
    label: "Diploma",
    shortLabel: "Diploma & Polytechnic",
    pattern: /diploma|polytechnic/i,
    defaultEntrance: "State Polytechnic Entrance / Merit",
    odishaEntrance: "SAMS Odisha / DTET Diploma Admission",
    biharEntrance: "BCECEB DCECE (PE) Polytechnic",
    eligibility: [
      "Passed Class 10 (Matriculation) with minimum 35% aggregate marks (with Mathematics and Science) for 1st-year 3-year Diploma Engineering.",
      "Passed Class 12 (+2 Science) or 2-year ITI for 2nd-year Diploma Lateral Entry admission.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      stateName === "Odisha"
        ? `Register on the official SAMS Odisha / DTET Diploma admission portal and choose AICTE-approved polytechnic colleges in ${placeLabel}.`
        : stateName === "Bihar"
          ? `Appear in DCECE (PE) conducted by BCECEB and participate in Bihar polytechnic counselling for colleges in ${placeLabel}.`
          : `Apply through the ${stateName} state polytechnic admission portal for AICTE-approved diploma institutes in ${placeLabel}.`,
      "Submit Class 10/12 marksheets, residence/category certificates, and lock branch preferences (Mechanical, Electrical, Civil, CSE, ETC).",
      "Report to the allotted polytechnic institute with original documents to finalize admission.",
    ],
  },
  bca: {
    slug: "bca",
    label: "BCA",
    shortLabel: "BCA (Computer Applications)",
    pattern: /\bbca\b|bachelor of computer application/i,
    defaultEntrance: "Merit / University Entrance / CUET",
    odishaEntrance: "Merit / SAMS / University Entrance",
    biharEntrance: "Merit / University Entrance",
    eligibility: [
      "Passed Class 12 (+2) in Science, Commerce, or Arts from a recognized board (some universities require Mathematics/Statistics/IT at +2 level).",
      "Minimum 45%–50% aggregate marks depending on university rules.",
    ],
    admissionSteps: (placeLabel) => [
      `Shortlist UGC/university-recognized BCA colleges in ${placeLabel} based on curriculum, computer lab infrastructure, fees, and placement support.`,
      "Apply online via the respective university or state higher education portal before the application deadline.",
      "Complete merit verification / entrance assessment and submit Class 12 documents to confirm enrollment.",
    ],
  },
  mba: {
    slug: "mba",
    label: "MBA",
    shortLabel: "MBA & PGDM",
    pattern: /\bmba\b|\bpgdm\b|master of business/i,
    defaultEntrance: "CAT / XAT / MAT / CMAT / OJEE",
    odishaEntrance: "OJEE MBA / CAT / XAT / MAT / CMAT",
    biharEntrance: "CAT / MAT / CMAT / University Entrance",
    eligibility: [
      "Bachelor's degree of minimum 3 years duration in any discipline from a recognized university.",
      "Minimum 50% aggregate marks in graduation (45% for reserved categories) as per AICTE norms.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      stateName === "Odisha"
        ? `Appear in OJEE MBA, CAT, XAT, MAT, or CMAT and apply for AICTE/UGC-approved MBA/PGDM institutes in ${placeLabel}.`
        : `Appear in CAT, XAT, MAT, CMAT, or the applicable state/university management entrance exam for colleges in ${placeLabel}.`,
      "Participate in state counselling (OJEE in Odisha) or institute-specific GD-PI rounds.",
      "Review total tuition fees, specialization options (Finance, Marketing, HR, Business Analytics), and placement records before locking admission.",
    ],
  },
  mca: {
    slug: "mca",
    label: "MCA",
    shortLabel: "MCA (Master of Computer Applications)",
    pattern: /\bmca\b|master of computer application/i,
    defaultEntrance: "NIMCET / OJEE MCA / State CET",
    odishaEntrance: "OJEE MCA Counselling",
    biharEntrance: "State / University MCA Entrance",
    eligibility: [
      "Passed BCA / Bachelor Degree in Computer Science Engineering or equivalent, OR passed B.Sc / B.Com / B.A with Mathematics at 10+2 or Graduation level.",
      "Minimum 50% aggregate marks (45% for reserved categories) as per AICTE guidelines.",
    ],
    admissionSteps: (placeLabel, stateName) => [
      stateName === "Odisha"
        ? `Appear in OJEE MCA or NIMCET and participate in centralized counselling for MCA colleges in ${placeLabel}.`
        : `Appear in NIMCET or the relevant state/university MCA entrance test for institutes in ${placeLabel}.`,
      "Lock preferred colleges, verify graduation documents, and confirm admission at the allotted campus.",
    ],
  },
};

export const SEO_STATES: Record<string, string> = {
  odisha: "Odisha",
  bihar: "Bihar",
  jharkhand: "Jharkhand",
};

/**
 * Canonical place slug aliases -> always 301-redirected to the canonical slug.
 */
export const PLACE_SLUG_ALIASES: Record<string, string> = {
  khurda: "khordha",
  baleswar: "balasore",
  katak: "cuttack",
  bbsr: "bhubaneswar",
};

/**
 * Alternate local spellings mentioned naturally on canonical place pages for SEO clarity.
 */
export const PLACE_ALT_NAMES: Record<string, string> = {
  balasore: "Baleswar",
  cuttack: "Katak",
  khordha: "Khurda",
  bhubaneswar: "BBSR",
};

export function slugifyPlace(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface ParsedSeoSlug {
  kind: "state" | "place";
  course: SeoCourseConfig | null;
  locationSlug: string;
  canonicalSlug: string;
  redirectTo: string | null;
}

/**
 * Strictly validates and parses:
 * - /colleges-in-{state|place}
 * - /{course}-colleges-in-{state|place}
 * Enforces lowercase, hyphens only, no spaces/dots/underscores/years, always plural "colleges".
 */
export function parseSeoDirectorySlug(rawSlug: string): ParsedSeoSlug | null {
  if (!rawSlug || !/^[a-z0-9-]+$/.test(rawSlug)) return null;
  if (/\b20\d{2}\b/.test(rawSlug)) return null;

  let course: SeoCourseConfig | null = null;
  let locationSlug = "";

  if (rawSlug.startsWith("colleges-in-")) {
    locationSlug = rawSlug.slice("colleges-in-".length);
  } else {
    const marker = "-colleges-in-";
    const idx = rawSlug.indexOf(marker);
    if (idx <= 0) return null;
    const coursePart = rawSlug.slice(0, idx) as SeoCourseSlug;
    if (!Object.hasOwn(SEO_COURSES, coursePart)) return null;
    course = SEO_COURSES[coursePart];
    locationSlug = rawSlug.slice(idx + marker.length);
  }

  if (!locationSlug || !/^[a-z0-9-]+$/.test(locationSlug)) return null;

  // Check canonical alias redirect (e.g. khurda -> khordha, baleswar -> balasore, katak -> cuttack, bbsr -> bhubaneswar)
  const aliasedLocation = PLACE_SLUG_ALIASES[locationSlug];
  if (aliasedLocation) {
    const canonicalSlug = course
      ? `${course.slug}-colleges-in-${aliasedLocation}`
      : `colleges-in-${aliasedLocation}`;
    return {
      kind: "place",
      course,
      locationSlug: aliasedLocation,
      canonicalSlug,
      redirectTo: `/${canonicalSlug}`,
    };
  }

  const isState = Object.hasOwn(SEO_STATES, locationSlug);
  const canonicalSlug = course
    ? `${course.slug}-colleges-in-${locationSlug}`
    : `colleges-in-${locationSlug}`;

  return {
    kind: isState ? "state" : "place",
    course,
    locationSlug,
    canonicalSlug,
    redirectTo: null,
  };
}

export interface SeoDirectoryCollegeRow {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  brochurePdfUrl: string | null;
  city: string;
  district: string | null;
  state: string;
  estYear: number | null;
  ownershipType: string;
  approvedBy: string[];
  naacGrade: string | null;
  nirfRank: number | null;
  ratingOverall: number;
  reviewCount: number;
  hostelInfo: string | null;
  updatedAt: Date;
  courses: Array<{
    specialization: string;
    totalFeesInr: number | null;
    firstYearFeesInr: number | null;
    hostelFeesYearlyInr: number | null;
    acceptedExamSlugs: string[];
    course: {
      degree: string;
      fullName: string;
      stream: string;
    };
  }>;
  placements: Array<{
    batchYear: number;
    averagePackageInr: bigint | number | null;
    highestPackageInr: bigint | number | null;
  }>;
}

function collegeMatchesCourse(c: SeoDirectoryCollegeRow, course: SeoCourseConfig): boolean {
  return c.courses.some((off) => {
    const txt = [
      off.specialization,
      off.course.degree,
      off.course.fullName,
      off.course.stream,
    ]
      .filter(Boolean)
      .join(" ");
    return course.pattern.test(txt);
  });
}

function collegeMatchesPlace(c: SeoDirectoryCollegeRow, placeSlug: string): boolean {
  const citySlug = slugifyPlace(c.city || "");
  const distSlug = slugifyPlace(c.district || "");
  const normCity = PLACE_SLUG_ALIASES[citySlug] || citySlug;
  const normDist = PLACE_SLUG_ALIASES[distSlug] || distSlug;

  // Special Rule from PDF: Bhubaneswar pages list Bhubaneswar colleges.
  // Khordha pages list the rest of Khordha district (excluding Bhubaneswar) so the two lists are not copies.
  if (placeSlug === "khordha") {
    if (normCity === "bhubaneswar") return false;
    return normCity === "khordha" || normDist === "khordha";
  }

  if (placeSlug === "bhubaneswar") {
    return normCity === "bhubaneswar";
  }

  return normCity === placeSlug || normDist === placeSlug;
}

export interface SeoDirectoryPageData {
  parsed: ParsedSeoSlug;
  locationLabel: string;
  stateName: string;
  stateSlug: string;
  altName: string | null;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  introParagraphs: string[];
  colleges: SeoDirectoryCollegeRow[];
  lastUpdated: Date;
  admissionSteps: string[];
  eligibility: string[];
  faqs: Array<{ question: string; answer: string }>;
  relatedCourseLinks: Array<{ label: string; href: string; count: number }>;
  nearbyPlaceLinks: Array<{ label: string; href: string; count: number }>;
  stateHubLink: { label: string; href: string } | null;
  crossLinkBhubaneswarOrKhordha: { label: string; href: string } | null;
}

export async function getSeoDirectoryPageData(
  rawSlug: string,
): Promise<{ redirectTo: string } | SeoDirectoryPageData | null> {
  const parsed = parseSeoDirectorySlug(rawSlug);
  if (!parsed) return null;
  if (parsed.redirectTo) return { redirectTo: parsed.redirectTo };

  // Load published colleges once with required fields
  const allPublished = (await db.college.findMany({
    where: { isPublished: true },
    orderBy: [{ nirfRank: "asc" }, { ratingOverall: "desc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      logoUrl: true,
      coverImageUrl: true,
      brochurePdfUrl: true,
      city: true,
      district: true,
      state: true,
      estYear: true,
      ownershipType: true,
      approvedBy: true,
      naacGrade: true,
      nirfRank: true,
      ratingOverall: true,
      reviewCount: true,
      hostelInfo: true,
      updatedAt: true,
      courses: {
        select: {
          specialization: true,
          totalFeesInr: true,
          firstYearFeesInr: true,
          hostelFeesYearlyInr: true,
          acceptedExamSlugs: true,
          course: {
            select: {
              degree: true,
              fullName: true,
              stream: true,
            },
          },
        },
      },
      placements: {
        take: 1,
        orderBy: { batchYear: "desc" },
        select: {
          batchYear: true,
          averagePackageInr: true,
          highestPackageInr: true,
        },
      },
    },
  })) as SeoDirectoryCollegeRow[];

  let locationColleges: SeoDirectoryCollegeRow[] = [];
  let locationLabel = "";
  let stateName = "";
  let stateSlug = "";

  if (parsed.kind === "state") {
    stateName = SEO_STATES[parsed.locationSlug];
    stateSlug = parsed.locationSlug;
    locationLabel = stateName;
    locationColleges = allPublished.filter(
      (c) => (c.state || "").trim().toLowerCase() === stateName.toLowerCase(),
    );
  } else {
    locationColleges = allPublished.filter((c) =>
      collegeMatchesPlace(c, parsed.locationSlug),
    );
    if (locationColleges.length === 0) return null;
    // Derive clean display label and parent state from real DB rows
    const stateCounts = new Map<string, number>();
    const cityCounts = new Map<string, number>();
    for (const c of locationColleges) {
      if (c.state) stateCounts.set(c.state.trim(), (stateCounts.get(c.state.trim()) || 0) + 1);
      if (c.city) cityCounts.set(c.city.trim(), (cityCounts.get(c.city.trim()) || 0) + 1);
    }
    stateName =
      Array.from(stateCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "Odisha";
    stateSlug = slugifyPlace(stateName);

    if (parsed.locationSlug === "khordha") {
      locationLabel = "Khordha";
    } else if (parsed.locationSlug === "balasore") {
      locationLabel = "Balasore";
    } else if (parsed.locationSlug === "cuttack") {
      locationLabel = "Cuttack";
    } else if (parsed.locationSlug === "bhubaneswar") {
      locationLabel = "Bhubaneswar";
    } else {
      locationLabel =
        Array.from(cityCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
        parsed.locationSlug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
    }
  }

  const matchedColleges = parsed.course
    ? locationColleges.filter((c) => collegeMatchesCourse(c, parsed.course!))
    : locationColleges;

  // Enforce PDF Rule: Publish a page ONLY if it has at least 3 real colleges.
  if (matchedColleges.length < MIN_COLLEGES_FOR_SEO_PAGE) {
    return null;
  }

  const altName = PLACE_ALT_NAMES[parsed.locationSlug] || null;
  const courseLabel = parsed.course?.label || null;

  const h1 = courseLabel
    ? `${courseLabel} Colleges in ${locationLabel}`
    : `Colleges in ${locationLabel}`;

  const metaTitle = courseLabel
    ? `${courseLabel} Colleges in ${locationLabel} 2027: Fees, Cutoff, Placement`
    : `Colleges in ${locationLabel} 2027: Courses, Fees & Admission Guide`;

  const govCount = matchedColleges.filter((c) =>
    /govt|government|public|central|state/i.test(c.ownershipType || ""),
  ).length;
  const pvtCount = matchedColleges.length - govCount;

  const altClause = altName ? ` (also known as ${altName})` : "";
  const metaDescription = courseLabel
    ? `Compare ${matchedColleges.length} ${courseLabel} colleges in ${locationLabel}${altClause}, ${stateName} for 2027 admissions with recorded tuition fees, approvals, hostel availability, and entrance routes.`
    : `Explore ${matchedColleges.length} published colleges in ${locationLabel}${altClause}, ${stateName} for 2027 admissions across B.Tech, Nursing, Pharmacy, Diploma, BCA, MBA, and MCA with fees and eligibility.`;

  const introParagraphs: string[] = [];
  if (courseLabel) {
    introParagraphs.push(
      `This directory lists ${matchedColleges.length} published ${courseLabel} colleges in ${locationLabel}${altClause}${parsed.kind === "place" ? `, ${stateName}` : ""} (${govCount > 0 ? `${govCount} government/public and ` : ""}${pvtCount} private ${pvtCount === 1 ? "institution" : "institutions"}). All entries below are compiled directly from recorded institutional data on Admission Here — missing fee, approval, or placement figures are intentionally left blank rather than estimated.`,
    );
    if (parsed.course?.slug === "btech" && stateName === "Odisha") {
      introParagraphs.push(
        `For 2027 B.Tech admissions in ${locationLabel} and across Odisha, regular first-year B.Tech seats in government and private engineering colleges are filled on JEE Main rank through centralized OJEE counselling.`,
      );
    } else if (parsed.course?.slug === "btech" && stateName === "Bihar") {
      introParagraphs.push(
        `For 2027 B.Tech admissions in ${locationLabel}, Bihar engineering seats are allotted through UGEAC counselling based on JEE Main ranks. Students from Bihar also explore Odisha campuses supporting Bihar Student Credit Card (BSCC) schemes.`,
      );
    }
  } else {
    introParagraphs.push(
      `Explore ${matchedColleges.length} published colleges and institutes in ${locationLabel}${altClause}${parsed.kind === "place" ? `, ${stateName}` : ""}. Students completing Class 12 (+2 Science, Commerce, or Arts) can compare recorded tuition fees, ownership type, regulatory approvals, entrance routes, and hostel availability in one table.`,
    );
    if (parsed.kind === "state") {
      introParagraphs.push(
        `In addition to major education hubs, this state directory includes colleges located in smaller towns and districts of ${stateName} so students can review every published institution in one place.`,
      );
    }
  }

  if (parsed.locationSlug === "khordha") {
    introParagraphs.push(
      `Note: This page covers colleges in Khordha (Khurda) district outside Bhubaneswar city limits. To view institutes inside Bhubaneswar city, visit our dedicated Bhubaneswar directory linked below.`,
    );
  }

  const lastUpdated = matchedColleges.reduce(
    (latest, c) => (c.updatedAt > latest ? c.updatedAt : latest),
    matchedColleges[0].updatedAt,
  );

  // Admission steps & eligibility
  const admissionSteps = parsed.course
    ? parsed.course.admissionSteps(locationLabel, stateName)
    : stateName === "Odisha"
      ? [
          `Identify your preferred programme (B.Tech, B.Sc Nursing, GNM, ANM, Pharmacy, Diploma, BCA, MBA, or MCA) offered by colleges in ${locationLabel}.`,
          "For regular B.Tech seats in Odisha, appear in JEE Main and register for OJEE counselling; for Nursing, Pharmacy, and Diploma courses, follow DMET Odisha, OJEE, or SAMS Odisha schedules.",
          "Verify regulatory approvals (AICTE, UGC, INC, PCI) and total annual tuition + hostel fees directly with the institution before seat confirmation.",
        ]
      : [
          `Choose your target course and review published colleges in ${locationLabel}, ${stateName}.`,
          `Appear for the required national or state entrance examination (such as JEE Main, NEET, UGEAC, BCECE, or university entrance tests) and participate in official counselling.`,
          "Complete document verification and fee payment within the published admission schedule.",
        ];

  const eligibility = parsed.course
    ? parsed.course.eligibility
    : [
        "For Undergraduate technical & health courses (B.Tech, B.Sc Nursing, B.Pharm): Passed Class 12 (+2 Science) with required PCM/PCB subjects from a recognized board.",
        "For GNM, ANM, BCA, BBA, and Diploma courses: Passed Class 10 or Class 12 (+2) in the stream specified by the respective council or affiliating university.",
        "For Postgraduate programmes (MBA, MCA, M.Tech): Relevant bachelor's degree with minimum qualifying marks as per AICTE/UGC guidelines.",
      ];

  // 4 to 6 factual, keyword-aligned FAQs (zero fabricated statistics)
  const faqs: Array<{ question: string; answer: string }> = [
    {
      question: `How many ${courseLabel ? `${courseLabel} ` : ""}colleges in ${locationLabel} are listed on Admission Here?`,
      answer: `There are currently ${matchedColleges.length} published ${courseLabel ? `${courseLabel} ` : ""}colleges in ${locationLabel}${altClause} listed on Admission Here${govCount > 0 ? `, including ${govCount} government/public and ${pvtCount} private institutions` : ""}.`,
    },
    ...(parsed.course?.slug === "btech" && stateName === "Odisha"
      ? [
          {
            question: `Which entrance exam is required for B.Tech admission in ${locationLabel} for 2027?`,
            answer: `Regular first-year B.Tech seats in ${locationLabel} and across Odisha are filled on JEE Main rank through centralized OJEE counselling. Diploma and B.Sc graduates applying for 2nd-year Lateral Entry appear in OJEE Lateral Entry.`,
          },
        ]
      : [
          {
            question: `What is the admission route for ${courseLabel || "college"} courses in ${locationLabel} in 2027?`,
            answer: parsed.course
              ? `Admissions typically follow ${stateName === "Odisha" ? parsed.course.odishaEntrance : stateName === "Bihar" ? parsed.course.biharEntrance : parsed.course.defaultEntrance}, subject to the official 2027 notification issued by the conducting authority.`
              : `Admissions depend on the chosen programme — JEE Main with OJEE/state counselling for B.Tech, state health/nursing portals for B.Sc Nursing/GNM/ANM, and state/university merit or entrance tests for Pharmacy, Diploma, BCA, MBA, and MCA.`,
          },
        ]),
    {
      question: `How can I check fees and hostel availability for ${courseLabel ? `${courseLabel} ` : ""}colleges in ${locationLabel}?`,
      answer: `Recorded tuition fees and hostel availability are displayed in the comparison table above. Where a college has not yet published updated 2027 fees, click the college profile link to inspect programme-level details or verify directly on the college website.`,
    },
    {
      question: `Are the ${courseLabel ? `${courseLabel} ` : ""}colleges in ${locationLabel} approved by national councils?`,
      answer: `Approval details (such as AICTE, UGC, INC, or PCI) are shown wherever recorded in our database. Students should always cross-check current-year affiliation and council approval on the official regulatory portal before paying fees.`,
    },
    {
      question: `Is Admission Here an official counselling portal for ${stateName} admissions?`,
      answer: `No. Admission Here is an independent private educational information platform built to help students in Odisha, Bihar, and Jharkhand compare colleges, courses, fees, and admission routes. Official counselling and seat allotment happen only on government portals such as OJEE, JoSAA, DMET, SAMS, and BCECEB.`,
    },
  ];

  // Related course links in the SAME place/state (ONLY live >= 3 pages!)
  const relatedCourseLinks: Array<{ label: string; href: string; count: number }> = [];
  for (const cfg of Object.values(SEO_COURSES)) {
    if (parsed.course && cfg.slug === parsed.course.slug) continue;
    const count = locationColleges.filter((c) => collegeMatchesCourse(c, cfg)).length;
    if (count >= MIN_COLLEGES_FOR_SEO_PAGE) {
      relatedCourseLinks.push({
        label: `${cfg.label} Colleges in ${locationLabel}`,
        href: `/${cfg.slug}-colleges-in-${parsed.locationSlug}`,
        count,
      });
    }
  }
  relatedCourseLinks.sort((a, b) => b.count - a.count);

  // Nearby / Other live places in the SAME state (ONLY live >= 3 pages!)
  const stateColleges = allPublished.filter(
    (c) => (c.state || "").trim().toLowerCase() === stateName.toLowerCase(),
  );
  const placeGroups = new Map<string, { label: string; count: number }>();
  for (const c of stateColleges) {
    const rawSlug = slugifyPlace(c.city || "");
    const pSlug = PLACE_SLUG_ALIASES[rawSlug] || rawSlug;
    if (!pSlug || pSlug === parsed.locationSlug) continue;
    const label =
      pSlug === "bhubaneswar"
        ? "Bhubaneswar"
        : pSlug === "cuttack"
          ? "Cuttack"
          : pSlug === "balasore"
            ? "Balasore"
            : pSlug === "khordha"
              ? "Khordha"
              : c.city.trim();
    const cur = placeGroups.get(pSlug) || { label, count: 0 };
    cur.count += 1;
    placeGroups.set(pSlug, cur);
  }
  const nearbyPlaceLinks = Array.from(placeGroups.entries())
    .filter(([, info]) => info.count >= MIN_COLLEGES_FOR_SEO_PAGE)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8)
    .map(([slug, info]) => ({
      label: `Colleges in ${info.label}`,
      href: `/colleges-in-${slug}`,
      count: info.count,
    }));

  // Parent state hub link (when viewing a place or course-in-place page)
  const stateHubLink =
    Object.hasOwn(SEO_STATES, stateSlug) &&
    stateColleges.length >= MIN_COLLEGES_FOR_SEO_PAGE &&
    !(parsed.kind === "state" && !parsed.course)
      ? {
          label: `All Colleges in ${stateName}`,
          href: `/colleges-in-${stateSlug}`,
        }
      : null;

  // Cross-link between Bhubaneswar and Khordha (when both live)
  let crossLinkBhubaneswarOrKhordha: { label: string; href: string } | null = null;
  if (parsed.locationSlug === "khordha") {
    const bbsrCount = stateColleges.filter((c) => collegeMatchesPlace(c, "bhubaneswar")).length;
    if (bbsrCount >= MIN_COLLEGES_FOR_SEO_PAGE) {
      crossLinkBhubaneswarOrKhordha = {
        label: "Colleges in Bhubaneswar (Khordha District HQ)",
        href: "/colleges-in-bhubaneswar",
      };
    }
  } else if (parsed.locationSlug === "bhubaneswar") {
    const khordhaRestCount = stateColleges.filter((c) => collegeMatchesPlace(c, "khordha")).length;
    if (khordhaRestCount >= MIN_COLLEGES_FOR_SEO_PAGE) {
      crossLinkBhubaneswarOrKhordha = {
        label: "Colleges in Khordha District (Outside Bhubaneswar)",
        href: "/colleges-in-khordha",
      };
    }
  }

  return {
    parsed,
    locationLabel,
    stateName,
    stateSlug,
    altName,
    h1,
    metaTitle,
    metaDescription,
    introParagraphs,
    colleges: matchedColleges,
    lastUpdated,
    admissionSteps,
    eligibility,
    faqs,
    relatedCourseLinks,
    nearbyPlaceLinks,
    stateHubLink,
    crossLinkBhubaneswarOrKhordha,
  };
}

export interface LiveSeoPageSummary {
  href: string;
  label: string;
  kind: "state" | "place" | "state-course" | "place-course";
  stateName: string;
  count: number;
  lastUpdated: Date;
}

/**
 * Dynamically discovers every live (>= 3 real colleges) SEO location & course page
 * from PostgreSQL for sitemap.xml, homepage internal linking, and filter canonicals.
 */
export async function getLiveSeoDirectoryPages(): Promise<LiveSeoPageSummary[]> {
  const colleges = (await db.college.findMany({
    where: { isPublished: true },
    select: {
      city: true,
      district: true,
      state: true,
      updatedAt: true,
      courses: {
        select: {
          specialization: true,
          course: { select: { degree: true, fullName: true, stream: true } },
        },
      },
    },
  })) as unknown as SeoDirectoryCollegeRow[];

  const results: LiveSeoPageSummary[] = [];

  for (const [stateSlug, stateName] of Object.entries(SEO_STATES)) {
    const stateColleges = colleges.filter(
      (c) => (c.state || "").trim().toLowerCase() === stateName.toLowerCase(),
    );
    if (stateColleges.length < MIN_COLLEGES_FOR_SEO_PAGE) continue;

    const latestStateDate = stateColleges.reduce(
      (max, c) => (c.updatedAt > max ? c.updatedAt : max),
      stateColleges[0].updatedAt,
    );

    results.push({
      href: `/colleges-in-${stateSlug}`,
      label: `Colleges in ${stateName}`,
      kind: "state",
      stateName,
      count: stateColleges.length,
      lastUpdated: latestStateDate,
    });

    // State + Course pages
    for (const cfg of Object.values(SEO_COURSES)) {
      const matched = stateColleges.filter((c) => collegeMatchesCourse(c, cfg));
      if (matched.length >= MIN_COLLEGES_FOR_SEO_PAGE) {
        const latest = matched.reduce(
          (max, c) => (c.updatedAt > max ? c.updatedAt : max),
          matched[0].updatedAt,
        );
        results.push({
          href: `/${cfg.slug}-colleges-in-${stateSlug}`,
          label: `${cfg.label} Colleges in ${stateName}`,
          kind: "state-course",
          stateName,
          count: matched.length,
          lastUpdated: latest,
        });
      }
    }

    // Place pages within this state
    const placeSlugs = new Map<string, string>();
    for (const c of stateColleges) {
      const rawCity = slugifyPlace(c.city || "");
      const normCity = PLACE_SLUG_ALIASES[rawCity] || rawCity;
      if (normCity) {
        placeSlugs.set(
          normCity,
          normCity === "bhubaneswar"
            ? "Bhubaneswar"
            : normCity === "cuttack"
              ? "Cuttack"
              : normCity === "balasore"
                ? "Balasore"
                : normCity === "khordha"
                  ? "Khordha"
                  : c.city.trim(),
        );
      }
      const rawDist = slugifyPlace(c.district || "");
      const normDist = PLACE_SLUG_ALIASES[rawDist] || rawDist;
      if (normDist && !placeSlugs.has(normDist)) {
        placeSlugs.set(
          normDist,
          normDist === "khordha"
            ? "Khordha"
            : normDist === "balasore"
              ? "Balasore"
              : normDist === "cuttack"
                ? "Cuttack"
                : (c.district || "").trim(),
        );
      }
    }

    for (const [pSlug, pLabel] of placeSlugs.entries()) {
      const placeColleges = stateColleges.filter((c) => collegeMatchesPlace(c, pSlug));
      if (placeColleges.length < MIN_COLLEGES_FOR_SEO_PAGE) continue;

      const latestPlace = placeColleges.reduce(
        (max, c) => (c.updatedAt > max ? c.updatedAt : max),
        placeColleges[0].updatedAt,
      );
      results.push({
        href: `/colleges-in-${pSlug}`,
        label: `Colleges in ${pLabel}`,
        kind: "place",
        stateName,
        count: placeColleges.length,
        lastUpdated: latestPlace,
      });

      // Place + Course pages
      for (const cfg of Object.values(SEO_COURSES)) {
        const matched = placeColleges.filter((c) => collegeMatchesCourse(c, cfg));
        if (matched.length >= MIN_COLLEGES_FOR_SEO_PAGE) {
          const latest = matched.reduce(
            (max, c) => (c.updatedAt > max ? c.updatedAt : max),
            matched[0].updatedAt,
          );
          results.push({
            href: `/${cfg.slug}-colleges-in-${pSlug}`,
            label: `${cfg.label} Colleges in ${pLabel}`,
            kind: "place-course",
            stateName,
            count: matched.length,
            lastUpdated: latest,
          });
        }
      }
    }
  }

  return results;
}
