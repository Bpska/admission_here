import { db } from "@/lib/db";

export interface MostSearchedCardItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  collegeSlugs: string[];
  createdAt: string;
  updatedAt: string;
}

type RawCardRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  collegeSlugs: string[] | null;
  createdAt: Date;
  updatedAt: Date;
};

function serializeCard(row: RawCardRow): MostSearchedCardItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description),
    icon: String(row.icon || "GraduationCap"),
    sortOrder: Number(row.sortOrder),
    isActive: Boolean(row.isActive),
    collegeSlugs: Array.isArray(row.collegeSlugs) ? row.collegeSlugs : [],
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

export function normalizeCardSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

let tableEnsured = false;

export async function ensureMostSearchedTable(): Promise<void> {
  if (tableEnsured) return;
  try {
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "MostSearchedCard" (
        "id" UUID NOT NULL DEFAULT gen_random_uuid(),
        "slug" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "icon" TEXT NOT NULL DEFAULT 'GraduationCap',
        "sortOrder" INTEGER NOT NULL DEFAULT 1,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "collegeSlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "MostSearchedCard_pkey" PRIMARY KEY ("id")
      );
    `);
    await db.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "MostSearchedCard_slug_key" ON "MostSearchedCard"("slug");
    `);
    await db.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "MostSearchedCard_isActive_sortOrder_idx" ON "MostSearchedCard"("isActive", "sortOrder");
    `);
    tableEnsured = true;
  } catch {
    // Allow callers to handle gracefully if DB is temporarily unreachable
  }
}

export async function getPublicMostSearchedCards(): Promise<MostSearchedCardItem[]> {
  try {
    await ensureMostSearchedTable();
    const rows = await db.$queryRaw<RawCardRow[]>`
      SELECT "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
      FROM "MostSearchedCard"
      WHERE "isActive" = true
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    `;
    return rows.map(serializeCard);
  } catch {
    return [];
  }
}

export async function getPublicMostSearchedCardBySlug(
  slug: string,
): Promise<MostSearchedCardItem | null> {
  try {
    await ensureMostSearchedTable();
    const rows = await db.$queryRaw<RawCardRow[]>`
      SELECT "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
      FROM "MostSearchedCard"
      WHERE "slug" = ${slug} AND "isActive" = true
      LIMIT 1
    `;
    return rows[0] ? serializeCard(rows[0]) : null;
  } catch {
    return null;
  }
}

export async function getAdminMostSearchedCards(): Promise<MostSearchedCardItem[]> {
  await ensureMostSearchedTable();
  const rows = await db.$queryRaw<RawCardRow[]>`
    SELECT "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
    FROM "MostSearchedCard"
    ORDER BY "sortOrder" ASC, "createdAt" ASC
  `;
  return rows.map(serializeCard);
}

export async function createMostSearchedCard(input: {
  title: string;
  description: string;
  icon?: string;
  isActive?: boolean;
  collegeSlugs?: string[];
}): Promise<MostSearchedCardItem> {
  const baseSlug = normalizeCardSlug(input.title) || "collection";
  let slug = baseSlug;
  const existing = await db.$queryRaw<Array<{ id: string }>>`
    SELECT "id"::text AS "id" FROM "MostSearchedCard" WHERE "slug" = ${slug} LIMIT 1
  `;
  if (existing.length > 0) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }

  const [maxRow] = await db.$queryRaw<Array<{ maxOrder: number | null }>>`
    SELECT MAX("sortOrder")::int AS "maxOrder" FROM "MostSearchedCard"
  `;
  const nextOrder = Number(maxRow?.maxOrder ?? 0) + 1;
  const slugs = Array.from(
    new Set((input.collegeSlugs || []).map((s) => s.trim()).filter(Boolean)),
  );
  const icon = (input.icon || "GraduationCap").trim();
  const active = input.isActive !== false;

  const [created] = await db.$queryRaw<RawCardRow[]>`
    INSERT INTO "MostSearchedCard" ("slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt")
    VALUES (${slug}, ${input.title.trim()}, ${input.description.trim()}, ${icon}, ${nextOrder}, ${active}, ${slugs}::text[], NOW(), NOW())
    RETURNING "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
  `;
  return serializeCard(created);
}

export async function updateMostSearchedCard(
  id: string,
  patch: {
    title?: string;
    description?: string;
    icon?: string;
    sortOrder?: number;
    isActive?: boolean;
    collegeSlugs?: string[];
  },
): Promise<MostSearchedCardItem | null> {
  const [current] = await db.$queryRaw<RawCardRow[]>`
    SELECT "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
    FROM "MostSearchedCard"
    WHERE "id" = ${id}::uuid
    LIMIT 1
  `;
  if (!current) return null;

  const nextTitle = patch.title !== undefined ? patch.title.trim() : current.title;
  const nextDesc =
    patch.description !== undefined ? patch.description.trim() : current.description;
  const nextIcon = patch.icon !== undefined ? patch.icon.trim() : current.icon;
  const nextOrder =
    patch.sortOrder !== undefined ? Number(patch.sortOrder) : Number(current.sortOrder);
  const nextActive =
    patch.isActive !== undefined ? Boolean(patch.isActive) : Boolean(current.isActive);
  const nextSlugs =
    patch.collegeSlugs !== undefined
      ? Array.from(new Set(patch.collegeSlugs.map((s) => s.trim()).filter(Boolean)))
      : current.collegeSlugs || [];

  const [updated] = await db.$queryRaw<RawCardRow[]>`
    UPDATE "MostSearchedCard"
    SET "title" = ${nextTitle},
        "description" = ${nextDesc},
        "icon" = ${nextIcon},
        "sortOrder" = ${nextOrder},
        "isActive" = ${nextActive},
        "collegeSlugs" = ${nextSlugs}::text[],
        "updatedAt" = NOW()
    WHERE "id" = ${id}::uuid
    RETURNING "id"::text AS "id", "slug", "title", "description", "icon", "sortOrder", "isActive", "collegeSlugs", "createdAt", "updatedAt"
  `;
  return updated ? serializeCard(updated) : null;
}

export async function deleteMostSearchedCard(id: string): Promise<boolean> {
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    DELETE FROM "MostSearchedCard" WHERE "id" = ${id}::uuid RETURNING "id"::text AS "id"
  `;
  return rows.length > 0;
}
