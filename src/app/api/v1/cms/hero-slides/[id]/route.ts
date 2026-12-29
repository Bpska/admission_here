import { NextResponse } from "next/server";
import { revalidatePublicPaths } from "@/lib/public-sync";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { deleteHeroSlideRecord, updateHeroSlideRecord } from "@/lib/hero-slider";

export const runtime = "nodejs";

const UpdateSlideSchema = z.object({
  title: z.string().trim().max(160).nullable().optional(),
  linkUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().min(1).max(99).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Slide not found." }, { status: 404 });
  }

  try {
    const parsed = UpdateSlideSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid slide update." }, { status: 400 });
    }

    const slide = await updateHeroSlideRecord(id, parsed.data);
    if (!slide) {
      return NextResponse.json({ error: "Slide not found." }, { status: 404 });
    }

    await revalidatePublicPaths(["/"]);
    return NextResponse.json({ slide });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to update slide." },
      { status: 400 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Slide not found." }, { status: 404 });
  }

  try {
    const deleted = await deleteHeroSlideRecord(id);
    if (!deleted) {
      return NextResponse.json({ error: "Slide not found or already deleted." }, { status: 404 });
    }

    await revalidatePublicPaths(["/"]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete slide." }, { status: 500 });
  }
}
