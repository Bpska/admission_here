import { db } from "@/lib/db";

export const RANK_PREDICTOR_KEY = "__RANK_PREDICTOR__";

export interface SavedDisciplineConfigEntry {
  key: string;
  sortOrder: number;
  isActive: boolean;
}

export interface DisciplineDisplayItem {
  key: string;
  title: string;
  subtitle: string;
  collegeCount: number | null;
  sortOrder: number;
  isActive: boolean;
  isPredictor?: boolean;
}

function normalizeSavedEntries(raw: unknown): SavedDisciplineConfigEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SavedDisciplineConfigEntry[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const rec = row as { key?: unknown; sortOrder?: unknown; isActive?: unknown };
    const key = typeof rec.key === "string" ? rec.key.trim() : "";
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const sortOrder =
      typeof rec.sortOrder === "number" && Number.isFinite(rec.sortOrder)
        ? Math.max(1, Math.round(rec.sortOrder))
        : out.length + 1;
    out.push({
      key,
      sortOrder,
      isActive: rec.isActive !== false,
    });
  }
  return out;
}

let disciplineTableEnsured = false;

async function ensureAcademicDisciplineTable(): Promise<void> {
  if (disciplineTableEnsured) return;
  try {
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcademicDisciplineConfig" (
        "id" TEXT NOT NULL DEFAULT 'default',
        "orderJson" JSONB,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "AcademicDisciplineConfig_pkey" PRIMARY KEY ("id")
      );
    `);
    disciplineTableEnsured = true;
  } catch {
    // Allow callers to fall back gracefully
  }
}

async function readSavedDisciplineConfig(): Promise<SavedDisciplineConfigEntry[]> {
  try {
    await ensureAcademicDisciplineTable();
    const rows = await db.$queryRaw<Array<{ orderJson: unknown }>>`
      SELECT "orderJson" FROM "AcademicDisciplineConfig" WHERE "id" = 'default' LIMIT 1
    `;
    return normalizeSavedEntries(rows[0]?.orderJson);
  } catch {
    return [];
  }
}

async function loadRawDisciplinePool(): Promise<DisciplineDisplayItem[]> {
  const [streamRows, exams] = await Promise.all([
    db.course.findMany({
      where: { offerings: { some: { college: { isPublished: true } } } },
      select: { stream: true },
      distinct: ["stream"],
      orderBy: { stream: "asc" },
    }),
    db.exam.findMany({
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
      take: 5,
    }),
  ]);

  const streams = streamRows.map((r) => r.stream).filter(Boolean);
  const counts = await Promise.all(
    streams.map(async (stream) => ({
      stream,
      count: await db.college.count({
        where: {
          isPublished: true,
          courses: { some: { course: { stream } } },
        },
      }),
    })),
  );

  const items: DisciplineDisplayItem[] = counts.map(({ stream, count }, idx) => ({
    key: stream,
    title: stream,
    subtitle: `${count} ${count === 1 ? "College" : "Colleges"}`,
    collegeCount: count,
    sortOrder: idx + 1,
    isActive: true,
  }));

  if (exams.length > 0) {
    items.push({
      key: RANK_PREDICTOR_KEY,
      title: "Rank Predictor",
      subtitle: exams.slice(0, 3).map((e) => e.name).join(", "),
      collegeCount: null,
      sortOrder: items.length + 1,
      isActive: true,
      isPredictor: true,
    });
  }

  return items;
}

export async function getAdminDisciplineOrderData(): Promise<DisciplineDisplayItem[]> {
  const [pool, saved] = await Promise.all([
    loadRawDisciplinePool(),
    readSavedDisciplineConfig(),
  ]);

  const savedMap = new Map(saved.map((item) => [item.key, item]));
  const merged = pool.map((item) => {
    const cfg = savedMap.get(item.key);
    return {
      ...item,
      sortOrder: cfg ? cfg.sortOrder : 1000 + item.sortOrder,
      isActive: cfg ? cfg.isActive : true,
    };
  });

  merged.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  return merged.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
}

export async function getOrderedDisciplinesForHome(): Promise<DisciplineDisplayItem[]> {
  const all = await getAdminDisciplineOrderData();
  return all.filter((item) => item.isActive);
}

export async function saveAdminDisciplineOrder(
  entries: SavedDisciplineConfigEntry[],
): Promise<SavedDisciplineConfigEntry[]> {
  await ensureAcademicDisciplineTable();
  const cleaned = normalizeSavedEntries(entries)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));

  await db.$executeRaw`
    INSERT INTO "AcademicDisciplineConfig" ("id", "orderJson", "updatedAt")
    VALUES ('default', ${JSON.stringify(cleaned)}::jsonb, NOW())
    ON CONFLICT ("id") DO UPDATE SET "orderJson" = ${JSON.stringify(cleaned)}::jsonb, "updatedAt" = NOW()
  `;

  return cleaned;
}
