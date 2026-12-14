import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isSameSiteRequest } from "@/lib/security";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

const Schema = z.object({
  details: z.string().trim().min(10, "Please explain what appears inaccurate (at least 10 characters).").max(1500),
});

export async function POST(request: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }

  try {
    const post = await db.blogPost.findUnique({
      where: { id, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!post) return NextResponse.json({ error: "Article not found." }, { status: 404 });

    const recentCount = await db.blogFactReport.count({
      where: {
        blogId: id,
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (recentCount >= 10) {
      return NextResponse.json(
        { error: "Too many reports received recently. Please try again later." },
        { status: 429 },
      );
    }

    const parsed = Schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details." },
        { status: 400 },
      );
    }

    await db.blogFactReport.create({
      data: {
        blogId: id,
        details: parsed.data.details,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Thank you. Our editorial team has logged your correction request for verification.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit report right now." },
      { status: 500 },
    );
  }
}
