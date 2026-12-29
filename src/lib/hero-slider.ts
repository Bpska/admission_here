import { db } from "@/lib/db";

export const MAX_ACTIVE_HERO_SLIDES = 6;
export const MAX_HERO_IMAGE_BYTES = 5 * 1024 * 1024;
export const MIN_SLIDE_INTERVAL_SECONDS = 2;
export const MAX_SLIDE_INTERVAL_SECONDS = 30;
export const DEFAULT_SLIDE_INTERVAL_SECONDS = 5;

export interface PublicHeroSlide {
  id: string;
  sortOrder: number;
  title: string | null;
  linkUrl: string | null;
  imageUrl: string;
}

export interface HeroPopularCollegeItem {
  slug: string;
  label: string;
}

export function normalizePopularColleges(raw: unknown): HeroPopularCollegeItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: HeroPopularCollegeItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { slug?: unknown; label?: unknown };
    const slug = typeof rec.slug === "string" ? rec.slug.trim() : "";
    const label = typeof rec.label === "string" ? rec.label.trim() : "";
    if (!slug || !label || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, label: label.slice(0, 100) });
    if (out.length >= 10) break;
  }
  return out;
}

async function readPopularCollegesFromConfig(): Promise<HeroPopularCollegeItem[]> {
  try {
    const rows = await db.$queryRaw<Array<{ popularCollegesJson: unknown }>>`
      SELECT "popularCollegesJson" FROM "HeroSliderConfig" WHERE "id" = 'default' LIMIT 1
    `;
    return normalizePopularColleges(rows[0]?.popularCollegesJson);
  } catch {
    return [];
  }
}

export interface HeroSlideSummary {
  id: string;
  sortOrder: number;
  title: string | null;
  linkUrl: string | null;
  mimeType: string;
  size: number;
  isActive: boolean;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

type RawHeroSlideMeta = {
  id: string;
  sortOrder: number;
  title: string | null;
  linkUrl?: string | null;
  mimeType: string;
  size: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function hasHeroDelegates() {
  const client = db as unknown as {
    heroSlide?: { findMany?: unknown };
    heroSliderConfig?: { findUnique?: unknown };
  };
  return Boolean(client.heroSlide?.findMany && client.heroSliderConfig?.findUnique);
}

export function serializeHeroSlide(s: RawHeroSlideMeta): HeroSlideSummary {
  return {
    id: s.id,
    sortOrder: Number(s.sortOrder),
    title: s.title,
    linkUrl: s.linkUrl ?? null,
    mimeType: s.mimeType,
    size: Number(s.size),
    isActive: Boolean(s.isActive),
    imageUrl: `/api/v1/hero-slides/${s.id}/image?v=${new Date(s.updatedAt).getTime()}`,
    createdAt: new Date(s.createdAt).toISOString(),
    updatedAt: new Date(s.updatedAt).toISOString(),
  };
}

export async function getPublicHeroSliderData(): Promise<{
  slides: PublicHeroSlide[];
  intervalSeconds: number;
  popularColleges: HeroPopularCollegeItem[];
}> {
  if (hasHeroDelegates()) {
    const [slides, config, popularColleges] = await Promise.all([
      db.heroSlide.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        take: MAX_ACTIVE_HERO_SLIDES,
        select: {
          id: true,
          sortOrder: true,
          title: true,
          linkUrl: true,
          updatedAt: true,
        },
      }),
      db.heroSliderConfig.findUnique({
        where: { id: "default" },
        select: { intervalSeconds: true },
      }),
      readPopularCollegesFromConfig(),
    ]);

    return {
      slides: slides.map((s) => ({
        id: s.id,
        sortOrder: s.sortOrder,
        title: s.title,
        linkUrl: s.linkUrl ?? null,
        imageUrl: `/api/v1/hero-slides/${s.id}/image?v=${s.updatedAt.getTime()}`,
      })),
      intervalSeconds: config?.intervalSeconds ?? DEFAULT_SLIDE_INTERVAL_SECONDS,
      popularColleges,
    };
  }

  // Fallback for a running dev server whose global PrismaClient was cached before migration 024
  const [slides, configs, popularColleges] = await Promise.all([
    db.$queryRaw<Array<{ id: string; sortOrder: number; title: string | null; linkUrl: string | null; updatedAt: Date }>>`
      SELECT "id"::text AS "id", "sortOrder", "title", "linkUrl", "updatedAt"
      FROM "HeroSlide"
      WHERE "isActive" = true
      ORDER BY "sortOrder" ASC, "createdAt" ASC
      LIMIT ${MAX_ACTIVE_HERO_SLIDES}
    `,
    db.$queryRaw<Array<{ intervalSeconds: number }>>`
      SELECT "intervalSeconds" FROM "HeroSliderConfig" WHERE "id" = 'default' LIMIT 1
    `,
    readPopularCollegesFromConfig(),
  ]);

  return {
    slides: slides.map((s) => ({
      id: s.id,
      sortOrder: Number(s.sortOrder),
      title: s.title,
      linkUrl: s.linkUrl ?? null,
      imageUrl: `/api/v1/hero-slides/${s.id}/image?v=${new Date(s.updatedAt).getTime()}`,
    })),
    intervalSeconds: configs[0]?.intervalSeconds ?? DEFAULT_SLIDE_INTERVAL_SECONDS,
    popularColleges,
  };
}

export async function getAdminHeroSliderData(): Promise<{
  slides: HeroSlideSummary[];
  intervalSeconds: number;
  popularColleges: HeroPopularCollegeItem[];
}> {
  if (hasHeroDelegates()) {
    const [slides, config, popularColleges] = await Promise.all([
      db.heroSlide.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          sortOrder: true,
          title: true,
          mimeType: true,
          size: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      db.heroSliderConfig.findUnique({
        where: { id: "default" },
        select: { intervalSeconds: true },
      }),
      readPopularCollegesFromConfig(),
    ]);

    return {
      slides: slides.map(serializeHeroSlide),
      intervalSeconds: config?.intervalSeconds ?? DEFAULT_SLIDE_INTERVAL_SECONDS,
      popularColleges,
    };
  }

  const [slides, configs, popularColleges] = await Promise.all([
    db.$queryRaw<RawHeroSlideMeta[]>`
      SELECT "id"::text AS "id", "sortOrder", "title", "mimeType", "size", "isActive", "createdAt", "updatedAt"
      FROM "HeroSlide"
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    `,
    db.$queryRaw<Array<{ intervalSeconds: number }>>`
      SELECT "intervalSeconds" FROM "HeroSliderConfig" WHERE "id" = 'default' LIMIT 1
    `,
    readPopularCollegesFromConfig(),
  ]);

  return {
    slides: slides.map(serializeHeroSlide),
    intervalSeconds: configs[0]?.intervalSeconds ?? DEFAULT_SLIDE_INTERVAL_SECONDS,
    popularColleges,
  };
}

export async function createHeroSlideRecord(input: {
  uploaderId: string;
  title: string | null;
  sortOrder?: number;
  mimeType: string;
  size: number;
  data: Uint8Array<ArrayBuffer>;
  isActive: boolean;
}): Promise<HeroSlideSummary> {
  if (hasHeroDelegates()) {
    const activeCount = await db.heroSlide.count({ where: { isActive: true } });
    if (input.isActive && activeCount >= MAX_ACTIVE_HERO_SLIDES) {
      throw new Error(
        `Maximum ${MAX_ACTIVE_HERO_SLIDES} active hero slides are allowed. Deactivate or delete an existing slide first, or upload this slide as inactive.`,
      );
    }

    const maxAgg = await db.heroSlide.aggregate({ _max: { sortOrder: true } });
    const sortOrder = input.sortOrder ?? (maxAgg._max.sortOrder ?? 0) + 1;

    const created = await db.heroSlide.create({
      data: {
        uploaderId: input.uploaderId,
        title: input.title,
        sortOrder,
        mimeType: input.mimeType,
        size: input.size,
        data: input.data,
        isActive: input.isActive,
      },
      select: {
        id: true,
        sortOrder: true,
        title: true,
        mimeType: true,
        size: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return serializeHeroSlide(created);
  }

  const [countRow] = await db.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count FROM "HeroSlide" WHERE "isActive" = true
  `;
  if (input.isActive && Number(countRow?.count ?? 0) >= MAX_ACTIVE_HERO_SLIDES) {
    throw new Error(
      `Maximum ${MAX_ACTIVE_HERO_SLIDES} active hero slides are allowed. Deactivate or delete an existing slide first, or upload this slide as inactive.`,
    );
  }

  const [maxRow] = await db.$queryRaw<Array<{ maxOrder: number | null }>>`
    SELECT MAX("sortOrder")::int AS "maxOrder" FROM "HeroSlide"
  `;
  const sortOrder = input.sortOrder ?? Number(maxRow?.maxOrder ?? 0) + 1;
  const buf = Buffer.from(input.data);

  const [created] = await db.$queryRaw<RawHeroSlideMeta[]>`
    INSERT INTO "HeroSlide" ("uploaderId", "title", "sortOrder", "mimeType", "size", "data", "isActive", "createdAt", "updatedAt")
    VALUES (${input.uploaderId}::uuid, ${input.title}, ${sortOrder}, ${input.mimeType}, ${input.size}, ${buf}, ${input.isActive}, NOW(), NOW())
    RETURNING "id"::text AS "id", "sortOrder", "title", "mimeType", "size", "isActive", "createdAt", "updatedAt"
  `;
  return serializeHeroSlide(created);
}

export async function batchUpdateHeroSlider(input: {
  intervalSeconds?: number;
  orders?: Array<{ id: string; sortOrder: number }>;
  popularColleges?: HeroPopularCollegeItem[];
}) {
  const sanitizedPopular =
    input.popularColleges !== undefined
      ? normalizePopularColleges(input.popularColleges)
      : undefined;

  if (hasHeroDelegates()) {
    await db.$transaction(async (tx) => {
      if (input.intervalSeconds !== undefined) {
        await tx.heroSliderConfig.upsert({
          where: { id: "default" },
          create: { id: "default", intervalSeconds: input.intervalSeconds },
          update: { intervalSeconds: input.intervalSeconds },
        });
      }
      if (sanitizedPopular !== undefined) {
        await tx.$executeRaw`
          INSERT INTO "HeroSliderConfig" ("id", "intervalSeconds", "popularCollegesJson", "updatedAt")
          VALUES ('default', ${DEFAULT_SLIDE_INTERVAL_SECONDS}, ${JSON.stringify(sanitizedPopular)}::jsonb, NOW())
          ON CONFLICT ("id") DO UPDATE SET "popularCollegesJson" = ${JSON.stringify(sanitizedPopular)}::jsonb, "updatedAt" = NOW()
        `;
      }
      if (input.orders && input.orders.length > 0) {
        for (const item of input.orders) {
          await tx.heroSlide.update({
            where: { id: item.id },
            data: { sortOrder: item.sortOrder },
          });
        }
      }
    });
    return;
  }

  await db.$transaction(async (tx) => {
    if (input.intervalSeconds !== undefined) {
      await tx.$executeRaw`
        INSERT INTO "HeroSliderConfig" ("id", "intervalSeconds", "updatedAt")
        VALUES ('default', ${input.intervalSeconds}, NOW())
        ON CONFLICT ("id") DO UPDATE SET "intervalSeconds" = ${input.intervalSeconds}, "updatedAt" = NOW()
      `;
    }
    if (sanitizedPopular !== undefined) {
      await tx.$executeRaw`
        INSERT INTO "HeroSliderConfig" ("id", "intervalSeconds", "popularCollegesJson", "updatedAt")
        VALUES ('default', ${DEFAULT_SLIDE_INTERVAL_SECONDS}, ${JSON.stringify(sanitizedPopular)}::jsonb, NOW())
        ON CONFLICT ("id") DO UPDATE SET "popularCollegesJson" = ${JSON.stringify(sanitizedPopular)}::jsonb, "updatedAt" = NOW()
      `;
    }
    if (input.orders && input.orders.length > 0) {
      for (const item of input.orders) {
        await tx.$executeRaw`
          UPDATE "HeroSlide"
          SET "sortOrder" = ${item.sortOrder}, "updatedAt" = NOW()
          WHERE "id" = ${item.id}::uuid
        `;
      }
    }
  });
}

export async function updateHeroSlideRecord(
  id: string,
  patch: { title?: string | null; sortOrder?: number; isActive?: boolean },
): Promise<HeroSlideSummary | null> {
  if (hasHeroDelegates()) {
    const existing = await db.heroSlide.findUnique({
      where: { id },
      select: { id: true, isActive: true },
    });
    if (!existing) return null;

    if (patch.isActive === true && !existing.isActive) {
      const activeCount = await db.heroSlide.count({ where: { isActive: true } });
      if (activeCount >= MAX_ACTIVE_HERO_SLIDES) {
        throw new Error(`Maximum ${MAX_ACTIVE_HERO_SLIDES} active hero slides are allowed on the homepage.`);
      }
    }

    const updated = await db.heroSlide.update({
      where: { id },
      data: {
        ...(patch.title !== undefined ? { title: patch.title || null } : {}),
        ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
        ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
      },
      select: {
        id: true,
        sortOrder: true,
        title: true,
        mimeType: true,
        size: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return serializeHeroSlide(updated);
  }

  const [existing] = await db.$queryRaw<Array<{ id: string; isActive: boolean }>>`
    SELECT "id"::text AS "id", "isActive" FROM "HeroSlide" WHERE "id" = ${id}::uuid LIMIT 1
  `;
  if (!existing) return null;

  if (patch.isActive === true && !existing.isActive) {
    const [countRow] = await db.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count FROM "HeroSlide" WHERE "isActive" = true
    `;
    if (Number(countRow?.count ?? 0) >= MAX_ACTIVE_HERO_SLIDES) {
      throw new Error(`Maximum ${MAX_ACTIVE_HERO_SLIDES} active hero slides are allowed on the homepage.`);
    }
  }

  const [current] = await db.$queryRaw<RawHeroSlideMeta[]>`
    SELECT "id"::text AS "id", "sortOrder", "title", "mimeType", "size", "isActive", "createdAt", "updatedAt"
    FROM "HeroSlide" WHERE "id" = ${id}::uuid LIMIT 1
  `;
  const nextTitle = patch.title !== undefined ? (patch.title || null) : current.title;
  const nextOrder = patch.sortOrder !== undefined ? patch.sortOrder : current.sortOrder;
  const nextActive = patch.isActive !== undefined ? patch.isActive : current.isActive;

  const [updated] = await db.$queryRaw<RawHeroSlideMeta[]>`
    UPDATE "HeroSlide"
    SET "title" = ${nextTitle}, "sortOrder" = ${nextOrder}, "isActive" = ${nextActive}, "updatedAt" = NOW()
    WHERE "id" = ${id}::uuid
    RETURNING "id"::text AS "id", "sortOrder", "title", "mimeType", "size", "isActive", "createdAt", "updatedAt"
  `;
  return serializeHeroSlide(updated);
}

export async function deleteHeroSlideRecord(id: string): Promise<boolean> {
  if (hasHeroDelegates()) {
    try {
      await db.heroSlide.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }

  const affected = await db.$executeRaw`
    DELETE FROM "HeroSlide" WHERE "id" = ${id}::uuid
  `;
  return Number(affected) > 0;
}

export async function getHeroSlideImageRecord(id: string): Promise<{
  mimeType: string;
  size: number;
  isActive: boolean;
  data: Uint8Array;
} | null> {
  if (hasHeroDelegates()) {
    const slide = await db.heroSlide.findUnique({
      where: { id },
      select: { mimeType: true, size: true, isActive: true, data: true },
    });
    if (!slide) return null;
    return {
      mimeType: slide.mimeType,
      size: slide.size,
      isActive: slide.isActive,
      data: slide.data,
    };
  }

  const [slide] = await db.$queryRaw<
    Array<{ mimeType: string; size: number; isActive: boolean; data: Buffer }>
  >`
    SELECT "mimeType", "size", "isActive", "data"
    FROM "HeroSlide"
    WHERE "id" = ${id}::uuid
    LIMIT 1
  `;
  if (!slide) return null;
  return {
    mimeType: slide.mimeType,
    size: Number(slide.size),
    isActive: Boolean(slide.isActive),
    data: new Uint8Array(slide.data),
  };
}
