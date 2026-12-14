import { NextResponse } from "next/server";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { getSeoPerformanceOverview } from "@/lib/blog-seo/gsc-analytics";

export const runtime = "nodejs";

export async function GET() {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  const data = await getSeoPerformanceOverview();
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
