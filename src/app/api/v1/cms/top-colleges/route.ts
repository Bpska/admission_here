import { NextRequest, NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { revalidatePublicPaths } from "@/lib/public-sync";
import { db } from "@/lib/db";
import {
  getSpotlightConfig,
  ODISHA_SPOTLIGHT_KEY,
  saveSpotlightConfig,
} from "@/lib/homepage-spotlight";

export async function GET() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const [config, colleges] = await Promise.all([
      getSpotlightConfig(ODISHA_SPOTLIGHT_KEY),
      db.college.findMany({
        where: { isPublished: true },
        orderBy: [{ state: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          shortName: true,
          city: true,
          state: true,
          ownershipType: true,
          ratingOverall: true,
          nirfRank: true,
          naacGrade: true,
          logoUrl: true,
        },
      }),
    ]);

    return NextResponse.json({
      selectedSlugs: config.collegeSlugs,
      ratings: config.ratings,
      colleges,
    });
  } catch (err) {
    console.error("[GET /api/v1/cms/top-colleges]", err);
    return NextResponse.json({ error: "Failed to load top colleges configuration." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isSameSiteRequest(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      collegeSlugs?: unknown;
      ratings?: Record<string, number>;
    };
    if (!Array.isArray(body?.collegeSlugs)) {
      return NextResponse.json({ error: "collegeSlugs array is required." }, { status: 400 });
    }

    const slugs = body.collegeSlugs
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.trim())
      .filter(Boolean);

    const saved = await saveSpotlightConfig(
      { collegeSlugs: slugs, ratings: body.ratings },
      ODISHA_SPOTLIGHT_KEY,
    );
    await revalidatePublicPaths([{ path: "/", type: "layout" }]);

    return NextResponse.json({
      selectedSlugs: saved.collegeSlugs,
      ratings: saved.ratings,
      message:
        saved.collegeSlugs.length > 0
          ? `Saved ${saved.collegeSlugs.length} spotlight college${saved.collegeSlugs.length === 1 ? "" : "s"} & ratings for the homepage.`
          : "Cleared custom selection — homepage will show default top Odisha colleges.",
    });
  } catch (err) {
    console.error("[PATCH /api/v1/cms/top-colleges]", err);
    return NextResponse.json({ error: "Failed to save top colleges configuration." }, { status: 500 });
  }
}
