import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { safeFetchPublicUrl } from "@/lib/blog-seo/ssrf-safe";
import { analyzeCompetitorUrls } from "@/lib/blog-seo/competitor-gap";

export const runtime = "nodejs";

const Schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("verifySource"),
    url: z.string().url().max(500),
  }),
  z.object({
    action: z.literal("analyzeCompetitors"),
    topic: z.string().trim().min(2).max(200),
    urls: z.array(z.string().max(500)).max(5),
  }),
]);

export async function POST(request: NextRequest) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }

  try {
    const parsed = Schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter valid public URL(s)." }, { status: 400 });
    }

    if (parsed.data.action === "verifySource") {
      try {
        const check = await safeFetchPublicUrl(parsed.data.url, {
          timeoutMs: 8000,
          maxBytes: 64 * 1024,
        });
        return NextResponse.json({
          reachable: check.ok,
          status: check.status,
          finalUrl: check.finalUrl,
          checkedAt: new Date().toISOString(),
          note: check.ok
            ? "URL responded cleanly. Confirm manually that the page explicitly verifies your article claim."
            : `Source returned HTTP ${check.status}. Inspect or replace the URL.`,
        });
      } catch (err: any) {
        return NextResponse.json({
          reachable: false,
          status: null,
          finalUrl: parsed.data.url,
          checkedAt: new Date().toISOString(),
          note: err?.message || "Could not verify URL reachability.",
        });
      }
    }

    const gap = await analyzeCompetitorUrls({
      topic: parsed.data.topic,
      urls: parsed.data.urls,
    });
    return NextResponse.json({ gap });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to verify URL." },
      { status: 500 },
    );
  }
}
