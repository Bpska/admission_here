import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { revalidatePublicPaths } from "@/lib/public-sync";
import {
  createMostSearchedCard,
  getAdminMostSearchedCards,
  updateMostSearchedCard,
} from "@/lib/most-searched";

export const runtime = "nodejs";

const CreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(320),
  icon: z.string().trim().max(40).optional(),
  isActive: z.boolean().optional(),
  collegeSlugs: z.array(z.string().trim().min(1)).max(100).optional(),
});

const ReorderSchema = z.object({
  orders: z
    .array(
      z.object({
        id: z.string().uuid(),
        sortOrder: z.number().int().min(1).max(200),
      }),
    )
    .min(1),
});

export async function GET() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Colleges admin access required." }, { status: 403 });
  }
  const cards = await getAdminMostSearchedCards();
  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Colleges admin access required." }, { status: 403 });
  }

  try {
    const parsed = CreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid card input." },
        { status: 400 },
      );
    }

    const card = await createMostSearchedCard(parsed.data);
    await revalidatePublicPaths([{ path: "/", type: "layout" }, "/colleges"]);
    return NextResponse.json({ card }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create card." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Colleges admin access required." }, { status: 403 });
  }

  try {
    const parsed = ReorderSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reorder payload." }, { status: 400 });
    }
    for (const item of parsed.data.orders) {
      await updateMostSearchedCard(item.id, { sortOrder: item.sortOrder });
    }
    await revalidatePublicPaths([{ path: "/", type: "layout" }, "/colleges"]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to reorder cards." }, { status: 500 });
  }
}
