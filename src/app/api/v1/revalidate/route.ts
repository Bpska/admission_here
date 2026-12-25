import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAppMode } from "@/lib/app-ports";
import { getRevalidationSecret } from "@/lib/public-sync";

function secretMatches(provided: unknown): boolean {
  if (typeof provided !== "string" || !provided) return false;
  const expected = getRevalidationSecret();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: getAppMode(),
    now: Date.now(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { path, type, paths, tag, secret } = body || {};

    if (!secretMatches(secret)) {
      return NextResponse.json({ error: "Invalid revalidation secret" }, { status: 401 });
    }

    if (Array.isArray(paths) && paths.length > 0) {
      const revalidated: string[] = [];
      for (const item of paths) {
        if (typeof item === "string" && item.startsWith("/")) {
          revalidatePath(item);
          revalidated.push(item);
        } else if (item && typeof item.path === "string" && item.path.startsWith("/")) {
          revalidatePath(item.path, item.type === "layout" ? "layout" : undefined);
          revalidated.push(item.path);
        }
      }
      return NextResponse.json({ revalidated: true, paths: revalidated, now: Date.now() });
    }

    if (typeof path === "string" && path.startsWith("/")) {
      revalidatePath(path, type === "layout" ? "layout" : undefined);
      return NextResponse.json({ revalidated: true, path, now: Date.now() });
    }

    if (typeof tag === "string" && tag.trim()) {
      revalidateTag(tag);
      return NextResponse.json({ revalidated: true, tag, now: Date.now() });
    }

    return NextResponse.json({ error: "Missing path, paths, or tag parameter" }, { status: 400 });
  } catch (error) {
    console.error("Revalidation error:", error);
    return NextResponse.json({ error: "Revalidation failed" }, { status: 500 });
  }
}
