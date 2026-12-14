import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { db } from "@/lib/db";
import { isSameSiteRequest } from "@/lib/security";

export const runtime = "nodejs";

const ClusterSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  mainTopic: z.string().trim().min(2).max(200),
  pillarBlogId: z.string().uuid().nullable().optional(),
  relatedKeywords: z.array(z.string().max(120)).max(50).default([]),
  futureTopics: z.array(z.string().max(200)).max(30).default([]),
  notes: z.string().max(2000).nullable().optional(),
});

export async function GET() {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  const clusters = await db.blogTopicCluster.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      blogs: {
        select: { id: true, title: true, slug: true, status: true, clusterRole: true },
        orderBy: { updatedAt: "desc" },
      },
    },
  });
  return NextResponse.json({ clusters });
}

export async function POST(request: NextRequest) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }

  try {
    const parsed = ClusterSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter valid cluster name and main topic." }, { status: 400 });
    }
    const data = parsed.data;
    const cluster = data.id
      ? await db.blogTopicCluster.update({
          where: { id: data.id },
          data: {
            name: data.name,
            mainTopic: data.mainTopic,
            pillarBlogId: data.pillarBlogId ?? null,
            relatedKeywords: data.relatedKeywords,
            futureTopics: data.futureTopics,
            notes: data.notes ?? null,
          },
        })
      : await db.blogTopicCluster.upsert({
          where: { name: data.name },
          create: {
            name: data.name,
            mainTopic: data.mainTopic,
            pillarBlogId: data.pillarBlogId ?? null,
            relatedKeywords: data.relatedKeywords,
            futureTopics: data.futureTopics,
            notes: data.notes ?? null,
          },
          update: {
            mainTopic: data.mainTopic,
            relatedKeywords: data.relatedKeywords,
            futureTopics: data.futureTopics,
            notes: data.notes ?? null,
          },
        });
    return NextResponse.json({ cluster });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to save topic cluster." },
      { status: 500 },
    );
  }
}
