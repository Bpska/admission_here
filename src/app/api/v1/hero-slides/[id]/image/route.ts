import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { getHeroSlideImageRecord } from "@/lib/hero-slider";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return new NextResponse(null, { status: 404 });
  }

  const slide = await getHeroSlideImageRecord(id);
  if (!slide) {
    return new NextResponse(null, { status: 404 });
  }

  if (!slide.isActive) {
    const access = await checkAdminAccess("all");
    if (!access.allowed) {
      return new NextResponse(null, { status: 404 });
    }
  }

  return new NextResponse(new Uint8Array(slide.data), {
    headers: {
      "Content-Type": slide.mimeType,
      "Content-Length": String(slide.size),
      "Cache-Control": slide.isActive ? "public, max-age=3600" : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
