import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { db } from "@/lib/db";
import { isSameSiteRequest } from "@/lib/security";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }
  const post = await db.blogPost.findUnique({
    where: { id },
    select: { authorId: true },
  });
  if (!post) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  if (!access.isSuperAdmin && post.authorId !== access.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const revisions = await db.blogRevision.findMany({
    where: { blogId: id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });
  return NextResponse.json({ revisions });
}

export async function POST(request: NextRequest, { params }: Context) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json();
  const revId = z.string().uuid().safeParse(body?.revisionId);
  if (!z.string().uuid().safeParse(id).success || !revId.success) {
    return NextResponse.json({ error: "Invalid revision ID." }, { status: 400 });
  }

  const post = await db.blogPost.findUnique({
    where: { id },
    select: { id: true, authorId: true },
  });
  if (!post) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  if (!access.isSuperAdmin && post.authorId !== access.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const rev = await db.blogRevision.findFirst({
    where: { id: revId.data, blogId: id },
  });
  if (!rev) return NextResponse.json({ error: "Revision not found." }, { status: 404 });

  return NextResponse.json({
    revision: {
      title: rev.title,
      contentMdx: rev.contentMdx,
      metaTitle: rev.metaTitle || "",
      metaDescription: rev.metaDescription || "",
      createdAt: rev.createdAt,
    },
  });
}
