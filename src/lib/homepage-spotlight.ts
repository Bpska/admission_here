import { db } from "@/lib/db";

export const ODISHA_SPOTLIGHT_KEY = "odisha_top";

export interface SpotlightConfigData {
  collegeSlugs: string[];
  ratings: Record<string, number>;
}

let spotlightTableEnsured = false;

export async function ensureHomepageSpotlightTable(): Promise<void> {
  if (spotlightTableEnsured) return;
  try {
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HomepageSpotlightConfig" (
        "id" TEXT NOT NULL DEFAULT 'odisha_top',
        "collegeSlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
        "ratingsJson" JSONB,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "HomepageSpotlightConfig_pkey" PRIMARY KEY ("id")
      );
    `);
    await db.$executeRawUnsafe(`
      ALTER TABLE "HomepageSpotlightConfig"
      ADD COLUMN IF NOT EXISTS "ratingsJson" JSONB;
    `);
    spotlightTableEnsured = true;
  } catch {
    // Allow graceful fallback if DB is temporarily unreachable
  }
}

function normalizeRatingsMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const slug = key.trim();
    const num = typeof val === "number" ? val : Number(val);
    if (!slug || !Number.isFinite(num)) continue;
    const clamped = Math.round(Math.min(5, Math.max(0, num)) * 10) / 10;
    if (clamped > 0) out[slug] = clamped;
  }
  return out;
}

export async function getSpotlightConfig(
  key: string = ODISHA_SPOTLIGHT_KEY,
): Promise<SpotlightConfigData> {
  try {
    await ensureHomepageSpotlightTable();
    const rows = await db.$queryRaw<
      Array<{ collegeSlugs: string[] | null; ratingsJson: unknown }>
    >`
      SELECT "collegeSlugs", "ratingsJson" FROM "HomepageSpotlightConfig" WHERE "id" = ${key} LIMIT 1
    `;
    const slugs = Array.isArray(rows[0]?.collegeSlugs)
      ? Array.from(new Set(rows[0].collegeSlugs.map((s) => String(s).trim()).filter(Boolean)))
      : [];
    const ratings = normalizeRatingsMap(rows[0]?.ratingsJson);
    return { collegeSlugs: slugs, ratings };
  } catch {
    return { collegeSlugs: [], ratings: {} };
  }
}

export async function saveSpotlightConfig(
  input: { collegeSlugs: string[]; ratings?: Record<string, number> },
  key: string = ODISHA_SPOTLIGHT_KEY,
): Promise<SpotlightConfigData> {
  await ensureHomepageSpotlightTable();
  const cleanedSlugs = Array.from(
    new Set(input.collegeSlugs.map((s) => String(s).trim()).filter(Boolean)),
  ).slice(0, 30);

  const normalizedRatings = normalizeRatingsMap(input.ratings);
  const keptRatings: Record<string, number> = {};
  for (const slug of cleanedSlugs) {
    if (normalizedRatings[slug] !== undefined) {
      keptRatings[slug] = normalizedRatings[slug];
    }
  }

  await db.$executeRaw`
    INSERT INTO "HomepageSpotlightConfig" ("id", "collegeSlugs", "ratingsJson", "updatedAt")
    VALUES (${key}, ${cleanedSlugs}::text[], ${JSON.stringify(keptRatings)}::jsonb, NOW())
    ON CONFLICT ("id") DO UPDATE
      SET "collegeSlugs" = ${cleanedSlugs}::text[],
          "ratingsJson" = ${JSON.stringify(keptRatings)}::jsonb,
          "updatedAt" = NOW()
  `;

  return { collegeSlugs: cleanedSlugs, ratings: keptRatings };
}

export async function getPublicOdishaSpotlightColleges() {
  const { collegeSlugs: configuredSlugs, ratings } = await getSpotlightConfig(
    ODISHA_SPOTLIGHT_KEY,
  );

  if (configuredSlugs.length > 0) {
    const matched = await db.college.findMany({
      where: {
        isPublished: true,
        slug: { in: configuredSlugs },
      },
      include: {
        courses: {
          include: { course: true },
          take: 1,
        },
        placements: {
          take: 1,
          orderBy: { batchYear: "desc" },
        },
      },
    });

    const bySlug = new Map(matched.map((c) => [c.slug, c]));
    const ordered = configuredSlugs
      .map((slug) => bySlug.get(slug))
      .filter((c): c is (typeof matched)[number] => Boolean(c))
      .map((c) => ({
        ...c,
        spotlightRating: ratings[c.slug] ?? (c.ratingOverall > 0 ? c.ratingOverall : null),
      }));

    if (ordered.length > 0) {
      return ordered;
    }
  }

  const fallback = await db.college.findMany({
    where: { isPublished: true, state: "Odisha" },
    orderBy: [{ nirfRank: "asc" }, { ratingOverall: "desc" }],
    take: 6,
    include: {
      courses: {
        include: { course: true },
        take: 1,
      },
      placements: {
        take: 1,
        orderBy: { batchYear: "desc" },
      },
    },
  });

  return fallback.map((c) => ({
    ...c,
    spotlightRating: ratings[c.slug] ?? (c.ratingOverall > 0 ? c.ratingOverall : null),
  }));
}
