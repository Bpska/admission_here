import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { revalidatePublicPaths } from "@/lib/public-sync";
import { deleteMostSearchedCard, updateMostSearchedCard } from "@/lib/most-searched";

export const runtime = "nodejs";

const UpdateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(4).max(320).optional(),
  icon: z.string().trim().max(40).optional(),
  sortOrder: z.number().int().min(1).max(200).optional(),
  isActive: z.boolean().optional(),
  collegeSlugs: z.array(z.string().trim().min(1)).max(100).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Colleges admin access required." }, { status: 403 });
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Card not found." }, { status: 404 });
  }

  try {
    const parsed = UpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 },
      );
    }
    const card = await updateMostSearchedCard(id, parsed.data);
    if (!card) {
      return NextResponse.json({ error: "Card not found." }, { status: 404 });
    }
    await revalidatePublicPaths([{ path: "/", type: "layout" }, "/colleges"]);
    return NextResponse.json({ card });
  } catch {
    return NextResponse.json({ error: "Unable to update card." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Colleges admin access required." }, { status: 403 });
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Card not found." }, { status: 404 });
  }

  try {
    const deleted = await deleteMostSearchedCard(id);
    if (!deleted) {
      return NextResponse.json({ error: "Card not found." }, { status: 404 });
    }
    await revalidatePublicPaths([{ path: "/", type: "layout" }, "/colleges"]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete card." }, { status: 500 });
  }
}
