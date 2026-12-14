import { randomUUID } from "node:crypto";
import { validateBlogDestination } from "@/lib/blog-destination";
import { getBlogStats } from "@/lib/blog-analytics";
import { publishDueScheduledBlogs } from "@/lib/blog-schedule";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { PostStatus, BlogCategory, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth/config";
import { validateBlogImages } from "@/lib/blog-images";

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100)
    .replace(/^-+|-+$/g, "");
}

const BlogSaveSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().max(120).optional(),
  title: z.string().min(3),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  featuredImageUrl: z
    .string()
    .refine(
      (value) =>
        !value ||
        /^\/api\/v1\/blog-images\/[a-f0-9-]{36}$/i.test(value) ||
        z.string().url().safeParse(value).success,
      "Invalid featured image",
    )
    .optional(),
  category: z.nativeEnum(BlogCategory).default(BlogCategory.CUTOFF_ANALYSIS),
  tags: z.array(z.string()).default([]),
  tldrSummary: z.array(z.string()).default([]),
  articleSummary: z.string().max(2000).nullable().optional(),
  keyTakeaways: z.array(z.string().max(400)).max(20).optional(),
  tocEnabled: z.boolean().optional(),
  contentMdx: z.string().min(10),
  faqsJson: z
    .array(z.object({ question: z.string().trim().min(1), answer: z.string().trim().min(1) }))
    .max(50)
    .optional(),
  isLiveBlog: z.boolean().default(false),
  liveUpdatesJson: z
    .array(
      z.object({
        id: z.string(),
        timestamp: z.string().datetime(),
        headline: z.string().min(1),
        bodyHtml: z.string(),
        isPinned: z.boolean().default(false),
      }),
    )
    .default([]),
  likesEnabled: z.boolean().optional(),
  commentsEnabled: z.boolean().optional(),
  showOnWebsiteBlog: z.boolean().optional(),
  publish: z.boolean().default(false),
  scheduledAt: z.string().datetime().nullable().optional(),
  authorId: z.string().uuid().optional(),
  relatedCollegeId: z.string().uuid().nullable().optional(),
  relatedExamId: z.string().uuid().nullable().optional(),
  canonicalUrl: z
    .string()
    .max(500)
    .refine((v) => !v || /^https?:\/\//i.test(v), "Canonical URL must start with http:// or https://")
    .nullable()
    .optional(),
  noIndex: z.boolean().optional(),
  noFollow: z.boolean().optional(),
  editorialStatus: z.string().max(40).optional(),
  featuredImageMetaJson: z.unknown().optional(),
  socialMetaJson: z.unknown().optional(),
  contentStrategyJson: z.unknown().optional(),
  keywordResearchJson: z.unknown().optional(),
  sourcesJson: z.unknown().optional(),
  internalLinksJson: z.unknown().optional(),
  competitorGapJson: z.unknown().optional(),
  seoAuditJson: z.unknown().optional(),
  clusterId: z.string().uuid().nullable().optional(),
  clusterRole: z.string().max(30).nullable().optional(),
  contentType: z.string().max(80).nullable().optional(),
  reviewFrequency: z.string().max(30).nullable().optional(),
  nextReviewAt: z.string().datetime().nullable().optional(),
  assignedReviewer: z.string().max(120).nullable().optional(),
  updatePriority: z.string().max(30).nullable().optional(),
  updateNotes: z.string().max(2000).nullable().optional(),
  outdatedFlag: z.boolean().optional(),
  reviewedByName: z.string().max(120).nullable().optional(),
  reviewerDesignation: z.string().max(120).nullable().optional(),
  factCheckedByName: z.string().max(120).nullable().optional(),
  revisionNote: z.string().max(200).optional(),
});

/** GET — list blogs. SUPER_ADMIN sees all; STAFF/AUTHOR sees own. */
export async function GET() {
  try {
    const session = await auth();
    const user = session?.user as any;
    const role = user?.role;
    const permissions: string[] = user?.permissions || [];

    if (
      role !== "SUPER_ADMIN" &&
      !((role === "STAFF" || role === "AUTHOR") && permissions.includes("blogs"))
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const where =
      role === "STAFF" || role === "AUTHOR" ? { authorId: user.id } : undefined;

    await publishDueScheduledBlogs();

    const posts = await db.blogPost.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { name: true, designation: true, id: true } },
        _count: { select: { generatedLeads: true } },
      },
    });

    const analytics = await getBlogStats(posts.map((post) => post.id));
    return NextResponse.json({
      success: true,
      posts: posts.map((post) => ({
        ...post,
        viewCount: analytics.perPost[post.id]?.views || 0,
        uniqueVisitors: analytics.perPost[post.id]?.visitors || 0,
      })),
      analytics: { views: analytics.views, visitors: analytics.visitors },
    });
  } catch (err: any) {
    console.error("Blog GET error:", err);
    return NextResponse.json({ error: "Failed to fetch blogs" }, { status: 500 });
  }
}

/** POST — create or update a blog post. */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const user = session?.user as any;
    const role = user?.role;
    const permissions: string[] = user?.permissions || [];

    if (
      role !== "SUPER_ADMIN" &&
      !((role === "STAFF" || role === "AUTHOR") && permissions.includes("blogs"))
    ) {
      return NextResponse.json(
        { error: "Unauthorized: blogs permission required" },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = BlogSaveSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid blog data", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const {
      id,
      slug: requestedSlug,
      title,
      metaTitle,
      metaDescription,
      featuredImageUrl,
      category,
      tags,
      tldrSummary,
      articleSummary,
      keyTakeaways,
      tocEnabled,
      contentMdx,
      faqsJson,
      isLiveBlog,
      liveUpdatesJson,
      publish,
      scheduledAt,
      showOnWebsiteBlog,
      likesEnabled,
      commentsEnabled,
      relatedCollegeId,
      relatedExamId,
      authorId: overrideAuthorId,
      canonicalUrl,
      noIndex,
      noFollow,
      editorialStatus,
      featuredImageMetaJson,
      socialMetaJson,
      contentStrategyJson,
      keywordResearchJson,
      sourcesJson,
      internalLinksJson,
      competitorGapJson,
      seoAuditJson,
      clusterId,
      clusterRole,
      contentType,
      reviewFrequency,
      nextReviewAt,
      assignedReviewer,
      updatePriority,
      updateNotes,
      outdatedFlag,
      reviewedByName,
      reviewerDesignation,
      factCheckedByName,
      revisionNote,
    } = parsed.data;

    const canPublish =
      role === "SUPER_ADMIN" ||
      permissions.includes("blogs:publish") ||
      permissions.includes("blogs");

    const parsedScheduleDate = scheduledAt ? new Date(scheduledAt) : null;
    const isFutureSchedule = Boolean(
      parsedScheduleDate &&
        !Number.isNaN(parsedScheduleDate.getTime()) &&
        parsedScheduleDate.getTime() > Date.now(),
    );
    const effectiveSchedule = isFutureSchedule && canPublish;
    const effectivePublish =
      (publish || (Boolean(parsedScheduleDate) && !isFutureSchedule)) &&
      canPublish &&
      !effectiveSchedule;

    // Slug resolution & uniqueness check
    let resolvedSlug = normalizeSlug(requestedSlug || title) || "article";
    const conflicting = await db.blogPost.findUnique({
      where: { slug: resolvedSlug },
      select: { id: true },
    });
    if (conflicting && conflicting.id !== id) {
      if (requestedSlug) {
        return NextResponse.json(
          { error: `URL slug "${resolvedSlug}" is already used by another article.` },
          { status: 409 },
        );
      }
      resolvedSlug = `${resolvedSlug}-${randomUUID().slice(0, 8)}`;
    }

    let resolvedAuthorId: string;
    if (role === "SUPER_ADMIN" && overrideAuthorId) {
      resolvedAuthorId = overrideAuthorId;
    } else if (user?.id) {
      resolvedAuthorId = user.id;
    } else {
      const fallbackAuthor =
        (await db.user.findFirst({ where: { role: { in: ["AUTHOR", "SUPER_ADMIN"] } } })) ||
        (await db.user.findFirst());
      if (!fallbackAuthor) {
        return NextResponse.json({ error: "No author account found in database" }, { status: 500 });
      }
      resolvedAuthorId = fallbackAuthor.id;
    }

    let previousContent = "";
    const previousPost = id
      ? await db.blogPost.findUnique({
          where: { id },
          select: {
            id: true,
            slug: true,
            authorId: true,
            contentMdx: true,
            featuredImageUrl: true,
            socialMetaJson: true,
            featuredImageMetaJson: true,
            showOnWebsiteBlog: true,
            relatedCollegeId: true,
            publishedAt: true,
            status: true,
          },
        })
      : null;

    if (id && !previousPost) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }
    if (id && (role === "STAFF" || role === "AUTHOR") && previousPost?.authorId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden: you can only edit your own blog posts" },
        { status: 403 },
      );
    }
    if (previousPost) {
      const prevOgImg = String((previousPost.socialMetaJson as any)?.ogImage || "");
      const prevMetaSocial = String((previousPost.featuredImageMetaJson as any)?.socialImageUrl || "");
      previousContent = `${previousPost.contentMdx || ""} ${previousPost.featuredImageUrl || ""} ${prevOgImg} ${prevMetaSocial}`;
    }

    const nextOgImg = String((socialMetaJson as any)?.ogImage || "");
    const nextMetaSocial = String((featuredImageMetaJson as any)?.socialImageUrl || "");
    const imageError = await validateBlogImages(
      `${contentMdx} ${featuredImageUrl || ""} ${nextOgImg} ${nextMetaSocial}`,
      user,
      previousContent,
    );
    if (imageError) return NextResponse.json({ error: imageError }, { status: 400 });

    if (
      relatedCollegeId &&
      !(await db.college.findUnique({
        where: { id: relatedCollegeId, isPublished: true },
        select: { id: true },
      }))
    ) {
      return NextResponse.json({ error: "Choose a published college." }, { status: 400 });
    }

    const destinationError = await validateBlogDestination(
      {
        showOnWebsiteBlog:
          showOnWebsiteBlog ?? previousPost?.showOnWebsiteBlog ?? true,
        contentMdx,
        relatedCollegeId:
          relatedCollegeId !== undefined
            ? relatedCollegeId
            : previousPost?.relatedCollegeId,
      },
      effectivePublish || effectiveSchedule,
    );
    if (destinationError) return NextResponse.json({ error: destinationError }, { status: 400 });

    let embedding: any = null;
    if (effectivePublish || effectiveSchedule) {
      const text = `${title} ${metaDescription || articleSummary || ""} ${tldrSummary.join(" ")}`;
      embedding = await generateEmbedding(text);
    }

    const nextStatus = effectiveSchedule
      ? PostStatus.SCHEDULED
      : effectivePublish
        ? PostStatus.PUBLISHED
        : editorialStatus === "ARCHIVED"
          ? PostStatus.ARCHIVED
          : editorialStatus === "PENDING_EDITORIAL_REVIEW" || editorialStatus === "PENDING_FACT_CHECK"
            ? PostStatus.IN_REVIEW
            : PostStatus.DRAFT;

    const nextPublishedAt = effectiveSchedule
      ? parsedScheduleDate!
      : effectivePublish
        ? parsedScheduleDate ||
          (previousPost?.status === PostStatus.PUBLISHED ? previousPost.publishedAt : null) ||
          new Date()
        : null;

    const effectiveEditorialStatus = effectiveSchedule
      ? "SCHEDULED"
      : effectivePublish
        ? "PUBLISHED"
        : editorialStatus || "DRAFT";

    const jsonVal = (v: unknown) =>
      v === undefined ? undefined : (v as Prisma.InputJsonValue);

    const postData: Prisma.BlogPostUncheckedUpdateInput = {
      ...(requestedSlug ? { slug: resolvedSlug } : {}),
      ...(likesEnabled !== undefined ? { likesEnabled } : {}),
      ...(commentsEnabled !== undefined ? { commentsEnabled } : {}),
      ...(showOnWebsiteBlog !== undefined ? { showOnWebsiteBlog } : {}),
      ...(faqsJson !== undefined ? { faqsJson: faqsJson as Prisma.InputJsonValue } : {}),
      title,
      metaTitle: metaTitle || null,
      metaDescription: metaDescription || null,
      featuredImageUrl: featuredImageUrl || null,
      category,
      tags,
      tldrSummary,
      ...(articleSummary !== undefined ? { articleSummary } : {}),
      ...(keyTakeaways !== undefined ? { keyTakeaways } : {}),
      ...(tocEnabled !== undefined ? { tocEnabled } : {}),
      contentMdx,
      isLiveBlog,
      liveUpdatesJson: liveUpdatesJson as Prisma.InputJsonValue,
      ...(relatedCollegeId !== undefined ? { relatedCollegeId } : {}),
      ...(relatedExamId !== undefined ? { relatedExamId } : {}),
      ...(role === "SUPER_ADMIN" && overrideAuthorId ? { authorId: overrideAuthorId } : {}),
      ...(canonicalUrl !== undefined ? { canonicalUrl: canonicalUrl || null } : {}),
      ...(canPublish && noIndex !== undefined ? { noIndex } : {}),
      ...(canPublish && noFollow !== undefined ? { noFollow } : {}),
      editorialStatus: effectiveEditorialStatus,
      ...(featuredImageMetaJson !== undefined
        ? { featuredImageMetaJson: jsonVal(featuredImageMetaJson) }
        : {}),
      ...(socialMetaJson !== undefined ? { socialMetaJson: jsonVal(socialMetaJson) } : {}),
      ...(contentStrategyJson !== undefined
        ? { contentStrategyJson: jsonVal(contentStrategyJson) }
        : {}),
      ...(keywordResearchJson !== undefined
        ? { keywordResearchJson: jsonVal(keywordResearchJson) }
        : {}),
      ...(sourcesJson !== undefined ? { sourcesJson: jsonVal(sourcesJson) } : {}),
      ...(internalLinksJson !== undefined
        ? { internalLinksJson: jsonVal(internalLinksJson) }
        : {}),
      ...(competitorGapJson !== undefined
        ? { competitorGapJson: jsonVal(competitorGapJson) }
        : {}),
      ...(seoAuditJson !== undefined ? { seoAuditJson: jsonVal(seoAuditJson) } : {}),
      ...(clusterId !== undefined ? { clusterId } : {}),
      ...(clusterRole !== undefined ? { clusterRole } : {}),
      ...(contentType !== undefined ? { contentType } : {}),
      ...(reviewFrequency !== undefined ? { reviewFrequency } : {}),
      ...(nextReviewAt !== undefined
        ? { nextReviewAt: nextReviewAt ? new Date(nextReviewAt) : null }
        : {}),
      ...(assignedReviewer !== undefined ? { assignedReviewer } : {}),
      ...(updatePriority !== undefined ? { updatePriority } : {}),
      ...(updateNotes !== undefined ? { updateNotes } : {}),
      ...(outdatedFlag !== undefined ? { outdatedFlag } : {}),
      ...(reviewedByName !== undefined
        ? {
            reviewedByName,
            ...(reviewedByName ? { lastReviewedAt: new Date() } : {}),
          }
        : {}),
      ...(reviewerDesignation !== undefined ? { reviewerDesignation } : {}),
      ...(factCheckedByName !== undefined
        ? {
            factCheckedByName,
            ...(factCheckedByName ? { lastVerifiedAt: new Date() } : {}),
          }
        : {}),
      status: nextStatus,
      publishedAt: nextPublishedAt,
    };

    const post = await db.$transaction(async (tx) => {
      let saved;
      if (id) {
        saved = await tx.blogPost.update({ where: { id }, data: postData });
        // Automatically record permanent redirect if slug changed on a previously published article
        if (
          previousPost &&
          previousPost.status === PostStatus.PUBLISHED &&
          requestedSlug &&
          previousPost.slug !== resolvedSlug
        ) {
          // Remove any inverse redirect to prevent loop
          await tx.blogSlugRedirect.deleteMany({
            where: { fromSlug: resolvedSlug },
          });
          // Collapse redirect chains pointing to previous slug
          await tx.blogSlugRedirect.updateMany({
            where: { toSlug: previousPost.slug },
            data: { toSlug: resolvedSlug },
          });
          await tx.blogSlugRedirect.upsert({
            where: { fromSlug: previousPost.slug },
            create: {
              fromSlug: previousPost.slug,
              toSlug: resolvedSlug,
              blogId: saved.id,
            },
            update: {
              toSlug: resolvedSlug,
              blogId: saved.id,
            },
          });
        }
      } else {
        saved = await tx.blogPost.create({
          data: {
            slug: resolvedSlug,
            title,
            metaTitle: metaTitle || null,
            metaDescription: metaDescription || null,
            featuredImageUrl: featuredImageUrl || null,
            category,
            tags,
            tldrSummary,
            articleSummary: articleSummary ?? null,
            keyTakeaways: keyTakeaways ?? [],
            tocEnabled: tocEnabled ?? true,
            contentMdx,
            isLiveBlog,
            liveUpdatesJson: liveUpdatesJson as Prisma.InputJsonValue,
            ...(faqsJson !== undefined ? { faqsJson: faqsJson as Prisma.InputJsonValue } : {}),
            ...(likesEnabled !== undefined ? { likesEnabled } : {}),
            ...(commentsEnabled !== undefined ? { commentsEnabled } : {}),
            ...(showOnWebsiteBlog !== undefined ? { showOnWebsiteBlog } : {}),
            ...(relatedCollegeId !== undefined ? { relatedCollegeId } : {}),
            ...(relatedExamId !== undefined ? { relatedExamId } : {}),
            canonicalUrl: canonicalUrl || null,
            noIndex: canPublish && noIndex ? true : false,
            noFollow: canPublish && noFollow ? true : false,
            editorialStatus: effectiveEditorialStatus,
            ...(featuredImageMetaJson !== undefined
              ? { featuredImageMetaJson: jsonVal(featuredImageMetaJson) }
              : {}),
            ...(socialMetaJson !== undefined ? { socialMetaJson: jsonVal(socialMetaJson) } : {}),
            ...(contentStrategyJson !== undefined
              ? { contentStrategyJson: jsonVal(contentStrategyJson) }
              : {}),
            ...(keywordResearchJson !== undefined
              ? { keywordResearchJson: jsonVal(keywordResearchJson) }
              : {}),
            ...(sourcesJson !== undefined ? { sourcesJson: jsonVal(sourcesJson) } : {}),
            ...(internalLinksJson !== undefined
              ? { internalLinksJson: jsonVal(internalLinksJson) }
              : {}),
            ...(competitorGapJson !== undefined
              ? { competitorGapJson: jsonVal(competitorGapJson) }
              : {}),
            ...(seoAuditJson !== undefined ? { seoAuditJson: jsonVal(seoAuditJson) } : {}),
            ...(clusterId !== undefined ? { clusterId } : {}),
            clusterRole: clusterRole ?? null,
            contentType: contentType ?? null,
            reviewFrequency: reviewFrequency ?? null,
            nextReviewAt: nextReviewAt ? new Date(nextReviewAt) : null,
            assignedReviewer: assignedReviewer ?? null,
            updatePriority: updatePriority ?? null,
            updateNotes: updateNotes ?? null,
            outdatedFlag: outdatedFlag ?? false,
            reviewedByName: reviewedByName ?? null,
            reviewerDesignation: reviewerDesignation ?? null,
            factCheckedByName: factCheckedByName ?? null,
            status: nextStatus,
            publishedAt: nextPublishedAt,
            authorId: resolvedAuthorId,
          },
        });
      }

      // Save immutable editorial revision snapshot
      await tx.blogRevision.create({
        data: {
          blogId: saved.id,
          editorId: user?.id || resolvedAuthorId,
          editorName: user?.name || "Editor",
          title,
          contentMdx,
          metaTitle: metaTitle || null,
          metaDescription: metaDescription || null,
          note:
            revisionNote ||
            (effectivePublish
              ? "Published"
              : effectiveSchedule
                ? "Scheduled"
                : "Draft saved"),
        },
      });

      return saved;
    });

    if ((effectivePublish || effectiveSchedule) && embedding) {
      try {
        await db.blogPost.update({ where: { id: post.id }, data: { embedding } });
      } catch (embErr) {
        console.warn("Vector embedding storage note:", embErr);
      }
    }

    try {
      revalidatePath("/", "layout");
      revalidatePath("/blog");
      revalidatePath(`/blog/${post.slug}`);
      if (previousPost && previousPost.slug !== post.slug) {
        revalidatePath(`/blog/${previousPost.slug}`);
      }
      revalidatePath("/sitemap.xml");
      revalidatePath("/llms.txt");
    } catch (e) {
      console.warn("Revalidation warning:", e);
    }

    return NextResponse.json({
      success: true,
      post,
      message: effectiveSchedule
        ? `Article scheduled for ${parsedScheduleDate!.toLocaleString("en-IN")}!`
        : effectivePublish
          ? "Article published and indexed!"
          : (publish || Boolean(scheduledAt)) && !canPublish
            ? "Draft saved. You don't have publish permission — ask the admin to publish."
            : "Draft saved successfully.",
    });
  } catch (err: any) {
    console.error("CMS blog save error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to save blog post" },
      { status: 500 },
    );
  }
}
