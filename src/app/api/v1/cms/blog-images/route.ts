import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { db } from "@/lib/db";
import { imageMimeType, MAX_IMAGE_BYTES } from "@/lib/image-format";

export const runtime = "nodejs";
const MAX_REQUEST_BYTES = MAX_IMAGE_BYTES + 1024 * 1024;

export async function POST(request: Request) {
  const url = new URL(request.url);
  const purpose = url.searchParams.get("purpose") === "colleges" ? "colleges" : "blogs";
  const skipOptimize = url.searchParams.get("raw") === "1";
  const access = await checkAdminAccess(purpose);
  if (!access.allowed) {
    return NextResponse.json(
      { error: "You do not have permission to upload these pictures." },
      { status: 403 },
    );
  }
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "Each picture must be 3 MB or smaller." },
      { status: 413 },
    );
  }
  try {
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ error: "Choose a picture." }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return NextResponse.json(
          { error: "Each picture must be 3 MB or smaller." },
          { status: 413 },
        );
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
    const altText = typeof form.get("altText") === "string" ? String(form.get("altText")).trim().slice(0, 220) : undefined;
    const caption = typeof form.get("caption") === "string" ? String(form.get("caption")).trim().slice(0, 300) : undefined;

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Choose a picture." }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Each picture must be 3 MB or smaller." },
        { status: 413 },
      );
    }
    const rawData = new Uint8Array(await file.arrayBuffer());
    const detectedMime = imageMimeType(rawData);
    if (!detectedMime || file.type !== detectedMime) {
      return NextResponse.json(
        { error: "Use a JPEG, PNG, GIF or WebP picture." },
        { status: 400 },
      );
    }

    let finalData: Uint8Array = rawData;
    let finalMime = detectedMime;
    let width: number | null = null;
    let height: number | null = null;
    let optimized = false;

    try {
      const meta = await sharp(rawData).metadata();
      width = meta.width ?? null;
      height = meta.height ?? null;

      // Optimize static JPEG/PNG/WebP images to resized WebP when smaller
      if (!skipOptimize && detectedMime !== "image/gif") {
        const webpBuf = await sharp(rawData)
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer({ resolveWithObject: true });
        if (webpBuf.data.byteLength > 0 && webpBuf.data.byteLength <= rawData.byteLength) {
          finalData = new Uint8Array(webpBuf.data);
          finalMime = "image/webp";
          width = webpBuf.info.width ?? width;
          height = webpBuf.info.height ?? height;
          optimized = true;
        }
      }
    } catch {
      // Keep original verified bytes if Sharp optimization is skipped.
    }

    const sha256 = createHash("sha256").update(finalData).digest("hex");
    const existing = await db.blogImage.findFirst({
      where: { sha256 },
      select: { id: true, width: true, height: true, size: true, mimeType: true, optimized: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          url: `/api/v1/blog-images/${existing.id}`,
          id: existing.id,
          width: existing.width,
          height: existing.height,
          size: existing.size,
          mimeType: existing.mimeType,
          optimized: existing.optimized,
          deduplicated: true,
        },
        { status: 200 },
      );
    }

    const image = await db.blogImage.create({
      data: {
        uploaderId: access.userId,
        mimeType: finalMime,
        size: finalData.byteLength,
        data: Buffer.from(finalData),
        sha256,
        altText: altText || null,
        caption: caption || null,
        width,
        height,
        optimized,
      },
    });
    return NextResponse.json(
      {
        url: `/api/v1/blog-images/${image.id}`,
        id: image.id,
        width,
        height,
        size: image.size,
        mimeType: finalMime,
        optimized,
        deduplicated: false,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to upload this picture. Please try again." },
      { status: 400 },
    );
  }
}
