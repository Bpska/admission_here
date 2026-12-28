import { NextResponse } from "next/server";
import { revalidatePublicPaths } from "@/lib/public-sync";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { imageMimeType } from "@/lib/image-format";
import { isSameSiteRequest } from "@/lib/security";
import {
  batchUpdateHeroSlider,
  createHeroSlideRecord,
  getAdminHeroSliderData,
  MAX_ACTIVE_HERO_SLIDES,
  MAX_HERO_IMAGE_BYTES,
  MAX_SLIDE_INTERVAL_SECONDS,
  MIN_SLIDE_INTERVAL_SECONDS,
} from "@/lib/hero-slider";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = MAX_HERO_IMAGE_BYTES + 1024 * 1024;

export async function GET() {
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const data = await getAdminHeroSliderData();
  return NextResponse.json({
    ...data,
    maxActiveSlides: MAX_ACTIVE_HERO_SLIDES,
  });
}

export async function POST(request: Request) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Each hero image must be 5 MB or smaller." }, { status: 413 });
  }

  try {
    const reader = request.body?.getReader();
    if (!reader) {
      return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return NextResponse.json({ error: "Each hero image must be 5 MB or smaller." }, { status: 413 });
      }
      chunks.push(value);
    }
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const form = await new Response(body, {
      headers: { "Content-Type": request.headers.get("content-type") || "" },
    }).formData();

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
    }
    if (file.size > MAX_HERO_IMAGE_BYTES) {
      return NextResponse.json({ error: "Each hero image must be 5 MB or smaller." }, { status: 413 });
    }

    const data = new Uint8Array(await file.arrayBuffer());
    const mimeType = imageMimeType(data);
    if (!mimeType || (file.type && file.type !== mimeType)) {
      return NextResponse.json({ error: "Use a JPEG, PNG, GIF, or WebP image." }, { status: 400 });
    }

    const rawTitle = form.get("title");
    const title = typeof rawTitle === "string" && rawTitle.trim() ? rawTitle.trim().slice(0, 160) : null;
    const rawActive = form.get("isActive");
    const wantActive = rawActive === null ? true : rawActive === "true";

    const rawOrder = form.get("sortOrder");
    const parsedOrder = typeof rawOrder === "string" && rawOrder.trim() ? Number(rawOrder) : NaN;
    const sortOrder =
      Number.isInteger(parsedOrder) && parsedOrder >= 1 && parsedOrder <= 99 ? parsedOrder : undefined;

    const slide = await createHeroSlideRecord({
      uploaderId: access.userId,
      title,
      sortOrder,
      mimeType,
      size: file.size,
      data,
      isActive: wantActive,
    });

    await revalidatePublicPaths(["/"]);
    return NextResponse.json({ slide }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to upload hero image. Please try again." },
      { status: 400 },
    );
  }
}

const BatchPatchSchema = z.object({
  intervalSeconds: z
    .number()
    .int()
    .min(MIN_SLIDE_INTERVAL_SECONDS)
    .max(MAX_SLIDE_INTERVAL_SECONDS)
    .optional(),
  orders: z
    .array(
      z.object({
        id: z.string().uuid(),
        sortOrder: z.number().int().min(1).max(99),
      }),
    )
    .optional(),
  popularColleges: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(120),
        label: z.string().trim().min(1).max(100),
      }),
    )
    .max(10)
    .optional(),
});

export async function PATCH(request: Request) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("all");
  if (!access.allowed) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = BatchPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid slider settings." }, { status: 400 });
    }

    await batchUpdateHeroSlider(parsed.data);

    await revalidatePublicPaths(["/"]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to update hero slider settings." }, { status: 500 });
  }
}
