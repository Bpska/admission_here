import { NextRequest, NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import {
  getSeoPerformanceOverview,
  type AnalyticsRangeDays,
} from "@/lib/blog-seo/gsc-analytics";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const seoAccess = await checkAdminAccess("seo-geo");
  const blogAccess = seoAccess.allowed ? seoAccess : await checkAdminAccess("blogs");
  if (!seoAccess.allowed && !blogAccess.allowed) {
    return NextResponse.json({ error: "Analytics access required." }, { status: 403 });
  }

  const rawDays = Number(request.nextUrl.searchParams.get("days") || "28");
  const days: AnalyticsRangeDays = rawDays === 7 || rawDays === 90 ? rawDays : 28;

  const data = await getSeoPerformanceOverview(days);
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
