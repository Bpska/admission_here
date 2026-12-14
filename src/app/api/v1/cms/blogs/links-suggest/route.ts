import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import {
  findDuplicateAndCannibalizationIssues,
  findInternalLinkSuggestions,
} from "@/lib/blog-seo/internal-links";
import { db } from "@/lib/db";
import { blogPreviewImage } from "@/lib/blog-image-display";
import { blogArticleHref } from "@/lib/blog-content";
import { extractBlogSlugFromLink, formatRelatedNewsDate } from "@/lib/related-blog-articles";
import { staffDisplayName } from "@/lib/staff-display";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  try {
    const targetUrl = request.nextUrl.searchParams.get("url")?.trim() || "";
    const excludeBlogId = request.nextUrl.searchParams.get("excludeId")?.trim() || "";

    if (targetUrl) {
      const slug = extractBlogSlugFromLink(targetUrl);
      if (!slug) {
        return NextResponse.json({ resolved: null });
      }
      const post = await db.blogPost.findUnique({
        where: { slug },
        select: {
          id: true,
          slug: true,
          title: true,
          featuredImageUrl: true,
          contentMdx: true,
          publishedAt: true,
          createdAt: true,
          showOnWebsiteBlog: true,
          relatedCollege: { select: { slug: true } },
          author: { select: { name: true, designation: true } },
        },
      });
      if (!post) {
        return NextResponse.json({ resolved: null });
      }
      return NextResponse.json({
        resolved: {
          url: blogArticleHref(post, post.relatedCollege?.slug),
          title: post.title,
          imageUrl: blogPreviewImage(post),
          authorName: post.author ? staffDisplayName(post.author) : "Admission Here",
          publishedDate: formatRelatedNewsDate(post.publishedAt || post.createdAt),
        },
      });
    }

    const blogs = await db.blogPost.findMany({
      where: {
        status: "PUBLISHED",
        ...(excludeBlogId ? { id: { not: excludeBlogId } } : {}),
      },
      select: {
        id: true,
        slug: true,
        title: true,
        featuredImageUrl: true,
        contentMdx: true,
        publishedAt: true,
        createdAt: true,
        showOnWebsiteBlog: true,
        relatedCollege: { select: { slug: true } },
        author: { select: { name: true, designation: true } },
      },
      orderBy: { publishedAt: "desc" },
      take: 60,
    });

    return NextResponse.json({
      blogs: blogs.map((post) => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        url: blogArticleHref(post, post.relatedCollege?.slug),
        imageUrl: blogPreviewImage(post),
        authorName: post.author ? staffDisplayName(post.author) : "Admission Here",
        publishedDate: formatRelatedNewsDate(post.publishedAt || post.createdAt),
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to resolve blog links right now." },
      { status: 500 },
    );
  }
}

const Schema = z.object({
  blogId: z.string().uuid().optional(),
  title: z.string().max(240).default(""),
  topic: z.string().max(240).default(""),
  primaryFocusKeyword: z.string().max(160).optional(),
  contentHtml: z.string().max(200000).default(""),
});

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
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const [suggestions, overlap, courses, exams, recentBlogs] = await Promise.all([
      findInternalLinkSuggestions(parsed.data),
      findDuplicateAndCannibalizationIssues({
        blogId: parsed.data.blogId,
        title: parsed.data.title,
        primaryFocusKeyword: parsed.data.primaryFocusKeyword,
      }),
      db.course.findMany({
        select: { slug: true, degree: true, fullName: true },
        orderBy: { degree: "asc" },
        take: 100,
      }),
      db.exam.findMany({
        select: { slug: true, name: true },
        orderBy: { name: "asc" },
        take: 100,
      }),
      db.blogPost.findMany({
        where: {
          status: "PUBLISHED",
          ...(parsed.data.blogId ? { id: { not: parsed.data.blogId } } : {}),
        },
        select: { id: true, slug: true, title: true },
        orderBy: { publishedAt: "desc" },
        take: 60,
      }),
    ]);

    return NextResponse.json({
      suggestions,
      duplicateTitleMatch: overlap.duplicateTitleMatch,
      cannibalizationMatches: overlap.cannibalizationMatches,
      entities: { courses, exams, blogs: recentBlogs },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze internal links right now." },
      { status: 500 },
    );
  }
}
