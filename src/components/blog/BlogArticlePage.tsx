import Link from "next/link";
import { staffDisplayName } from "@/lib/staff-display";
import { BlogCoverImage } from "./BlogCoverImage";
import { publishDueScheduledBlogs } from "@/lib/blog-schedule";
import { BlogShareTools } from "./BlogShareTools";
import { analyzeBlogContent } from "@/lib/blog-readability";
import { suggestBlogMetadata } from "@/lib/blog-suggestions";
import { blogPreviewImage, safeBlogImageUrl } from "@/lib/blog-image-display";
import { resolveRelatedNewsSidebar } from "@/lib/related-blog-articles";
import { RelatedNewsSidebar } from "./RelatedNewsSidebar";
import { auth } from "@/lib/auth/config";
import { blogAccountIdentity, blogEngagement } from "@/lib/blog-engagement";
import { BlogEngagement } from "@/components/blog/BlogEngagement";
import { getPostBlogStats } from "@/lib/blog-analytics";
import { BlogViewTracker } from "@/components/blog/BlogViewTracker";
import { canonicalBlogHref, publishedBlogColleges } from "@/lib/blog-destination";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import {
  generateNewsArticleJsonLd,
  generateFaqJsonLd,
  generateBreadcrumbJsonLd,
} from "@/lib/seo/json-ld";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { RichBlogRenderer } from "@/components/blog/RichBlogRenderer";
import { FactReportWidget } from "@/components/blog/FactReportWidget";
import {
  blogCategoryLabel,
  type FeaturedImageMeta,
  OfficialSourceItem,
  SocialMeta,
} from "@/lib/blog-seo/types";
import {
  Calendar,
  User,
  Radio,
  Eye,
  Clock,
  HelpCircle,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { LiveUpdateItem } from "@/components/blog/LiveBlogTicker";

interface BlogPostPageProps {
  params: Promise<{ slug: string; collegeSlug?: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await db.blogPost.findUnique({
    where: { slug, status: "PUBLISHED" },
    include: { author: { select: { name: true, designation: true } } },
  });

  if (!post) {
    return constructSeoMetadata({
      title: "Article Not Found",
      description: "The requested article could not be found.",
      noIndex: true,
    });
  }

  const socialMeta = (post.socialMetaJson as SocialMeta | null) || null;
  const imgMeta = (post.featuredImageMetaJson as FeaturedImageMeta | null) || null;
  const description =
    post.metaDescription?.trim() ||
    post.articleSummary?.trim() ||
    suggestBlogMetadata(post.title, analyzeBlogContent(post.contentMdx).text)
      .metaDescription ||
    `Read ${post.title} on Admission Here.`;

  const ogImg =
    socialMeta?.ogImage?.trim() ||
    imgMeta?.socialImageUrl?.trim() ||
    blogPreviewImage(post) ||
    "/logo.png";

  const metadata = constructSeoMetadata({
    title: post.metaTitle?.trim() || post.title,
    description,
    canonicalPath: (await canonicalBlogHref(post)) || `/blog/${slug}`,
    canonicalUrl: post.canonicalUrl?.trim() || undefined,
    ogTitle: socialMeta?.ogTitle?.trim() || undefined,
    ogDescription: socialMeta?.ogDescription?.trim() || undefined,
    ogImageAlt: imgMeta?.altText?.trim() || post.title,
    type: "article",
    ogImage: ogImg,
    keywords: post.tags,
    noIndex: post.noIndex,
    noFollow: post.noFollow,
  });

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article" as const,
      publishedTime: (post.publishedAt || post.createdAt).toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.author.name],
      tags: post.tags,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug, collegeSlug } = await params;
  await publishDueScheduledBlogs();

  const post = await db.blogPost.findUnique({
    where: { slug, status: "PUBLISHED" },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          designation: true,
          bio: true,
          expertise: true,
        },
      },
      relatedCollege: {
        select: {
          id: true,
          slug: true,
          name: true,
          city: true,
          state: true,
          nirfRank: true,
          ratingOverall: true,
          logoUrl: true,
          isPublished: true,
        },
      },
    },
  });

  if (!post) {
    // Check permanent redirect map before 404
    const redir = await db.blogSlugRedirect.findUnique({
      where: { fromSlug: slug },
      include: {
        blog: {
          select: {
            slug: true,
            status: true,
            showOnWebsiteBlog: true,
            contentMdx: true,
            relatedCollegeId: true,
          },
        },
      },
    });
    if (redir?.blog && redir.blog.status === "PUBLISHED") {
      const targetHref = await canonicalBlogHref(redir.blog);
      if (targetHref) permanentRedirect(targetHref);
    }
    notFound();
  }

  const canonicalPath = await canonicalBlogHref(post);
  if (!canonicalPath) notFound();
  if (post.showOnWebsiteBlog && collegeSlug) redirect(canonicalPath);
  if (!post.showOnWebsiteBlog && !collegeSlug) redirect(canonicalPath);
  const college = !post.showOnWebsiteBlog
    ? (await publishedBlogColleges(post)).find((c) => c.slug === collegeSlug)
    : null;
  if (!post.showOnWebsiteBlog && !college) notFound();

  const stats = await getPostBlogStats(post.id);
  const session = await auth();
  const viewer = session?.user?.id ? { name: session.user.name || "Reader" } : null;
  const engagement = await blogEngagement(
    post.id,
    session?.user?.id ? blogAccountIdentity(session.user.id) : "",
  );
  const relatedNewsItems = await resolveRelatedNewsSidebar(post, college || null);
  const reading = analyzeBlogContent(post.contentMdx);
  const description =
    post.metaDescription?.trim() ||
    post.articleSummary?.trim() ||
    suggestBlogMetadata(post.title, reading.text).metaDescription;

  const imgMeta = (post.featuredImageMetaJson as FeaturedImageMeta | null) || null;
  const sources = (Array.isArray(post.sourcesJson)
    ? post.sourcesJson
    : []) as unknown as OfficialSourceItem[];
  const faqs = ((post.faqsJson as Array<{ question: string; answer: string }>) || []).filter(
    (f) => f.question?.trim() && f.answer?.trim(),
  );

  const articleSchema = generateNewsArticleJsonLd({
    title: post.title,
    slug: post.slug,
    metaDescription: description,
    featuredImageUrl: blogPreviewImage(post),
    publishedAt: post.publishedAt || post.createdAt,
    updatedAt: post.updatedAt,
    authorName: post.author.name,
    authorDesignation: post.author.designation,
    canonicalPath,
    articleType: ["EXAM_NEWS", "ADMISSION_ALERT"].includes(post.category)
      ? "NewsArticle"
      : "BlogPosting",
    wordCount: reading.wordCount,
    readingMinutes: reading.readingMinutes,
    category: blogCategoryLabel(post),
    tags: post.tags,
  });

  const faqSchema = generateFaqJsonLd(faqs);

  const breadcrumbs = college
    ? [
        { label: college.name, href: `/college/${college.slug}` },
        { label: "College Blogs", href: `/college/${college.slug}/blogs` },
        { label: post.title },
      ]
    : [
        { label: "Blog", href: "/blog" },
        {
          label: blogCategoryLabel(post),
          href: `/blog/category/${post.category.toLowerCase().replace(/_/g, "-")}`,
        },
        { label: post.title },
      ];

  const breadcrumbSchema = generateBreadcrumbJsonLd(
    breadcrumbs.map((b) => ({ name: b.label, url: b.href || canonicalPath })),
  );

  const coverAlt =
    imgMeta?.isDecorative
      ? ""
      : imgMeta?.altText?.trim() || post.title;

  const hasRelatedSidebar = relatedNewsItems.length > 0;

  return (
    <div
      className={`${
        hasRelatedSidebar ? "max-w-7xl" : "max-w-4xl"
      } mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6`}
    >
      <JsonLdScript data={[articleSchema, faqSchema, breadcrumbSchema].filter(Boolean)} />

      <Breadcrumbs items={breadcrumbs} />

      <div
        className={
          hasRelatedSidebar
            ? "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-8 lg:gap-10 items-start"
            : "space-y-6"
        }
      >
        <div className="min-w-0 space-y-6">
          {/* Header */}
          <header className="space-y-4 border-b border-border/80 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wider">
                {blogCategoryLabel(post)}
              </span>
              {post.isLiveBlog && (
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-600 bg-red-500/10 px-3 py-1 rounded-full animate-pulse">
                  <Radio className="w-3.5 h-3.5" /> LIVE UPDATES
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground pt-1">
              <Link
                href={`/author/${post.author.id}`}
                className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-primary"
              >
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>By {staffDisplayName(post.author)}</span>
              </Link>
              {post.reviewedByName && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Reviewed by {post.reviewedByName}
                  {post.reviewerDesignation ? ` (${post.reviewerDesignation})` : ""}
                </span>
              )}
              {post.factCheckedByName && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Fact-checked by {post.factCheckedByName}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <time dateTime={new Date(post.publishedAt || post.createdAt).toISOString()}>
                  Published{" "}
                  {new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <BlogViewTracker key={post.id} blogId={post.id} initialViews={stats.views} />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {reading.readingMinutes} min read
              </span>
              {post.updatedAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) !==
                (post.publishedAt || post.createdAt).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                }) && (
                <span>
                  Updated{" "}
                  <time dateTime={post.updatedAt.toISOString()}>
                    {post.updatedAt.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kolkata",
                    })}
                  </time>
                </span>
              )}
            </div>
          </header>

      {post.outdatedFlag && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
          <span>
            Editorial notice: Some admission dates or schedules in this article are currently under review for the latest academic session. Confirm current details on the official portal.
          </span>
        </div>
      )}

      <BlogShareTools
        title={post.title}
        path={canonicalPath}
        commentsEnabled={post.commentsEnabled && !!engagement}
      />

      {(safeBlogImageUrl(post.featuredImageUrl) || !blogPreviewImage(post)) && (
        <figure className="overflow-hidden rounded-2xl border">
          <BlogCoverImage
            src={post.featuredImageUrl}
            alt={coverAlt}
            priority
            variant="article"
          />
          {(imgMeta?.caption || imgMeta?.credit) && (
            <figcaption className="px-4 py-2 text-xs text-muted-foreground bg-muted/20 border-t">
              {imgMeta.caption}
              {imgMeta.caption && imgMeta.credit ? " · " : ""}
              {imgMeta.credit ? `Credit: ${imgMeta.credit}` : ""}
            </figcaption>
          )}
        </figure>
      )}

      {/* Article Summary & Key Takeaways (seamless in-page overview) */}
      {(post.articleSummary?.trim() || post.keyTakeaways.length > 0) && (
        <section
          aria-label="Article Summary and Key Takeaways"
          className="pb-5 border-b border-border/80 space-y-3"
        >
          <h2 className="text-base sm:text-lg font-extrabold text-foreground">
            Key Summary &amp; Takeaways
          </h2>
          {post.articleSummary?.trim() && (
            <p className="text-sm text-foreground/90 leading-relaxed">
              {post.articleSummary}
            </p>
          )}
          {post.keyTakeaways.length > 0 && (
            <ul className="space-y-1.5 text-sm text-foreground/90">
              {post.keyTakeaways.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-1" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Main Body with Shortcodes, Dynamic TOC & Responsive Educational Content */}
      <RichBlogRenderer
        content={post.contentMdx}
        tldrSummary={post.tldrSummary}
        tocEnabled={post.tocEnabled}
        isLiveBlog={post.isLiveBlog}
        liveUpdates={(post.liveUpdatesJson as unknown as LiveUpdateItem[]) || undefined}
        relatedCollege={post.relatedCollege?.isPublished ? post.relatedCollege : null}
        blogId={post.id}
      />

      {/* Official Sources & References Section */}
      {sources.filter((s) => s.url && s.name).length > 0 && (
        <section className="pt-6 border-t border-border/80 space-y-3">
          <h2 className="font-extrabold text-base sm:text-lg text-foreground flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span>Official Sources &amp; References</span>
          </h2>
          <ol className="divide-y divide-border/60 text-xs sm:text-sm list-decimal pl-5 space-y-2">
            {sources
              .filter((s) => s.url && s.name)
              .map((src) => (
                <li key={src.id} className="pt-2 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>{src.name}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {src.organization}
                        {src.referencedClaim ? ` · ${src.referencedClaim}` : ""}
                        {src.lastVerifiedDate ? ` · Checked ${src.lastVerifiedDate}` : ""}
                      </p>
                    </div>
                    {src.status === "VERIFIED" && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Verified Source
                      </span>
                    )}
                  </div>
                </li>
              ))}
          </ol>
        </section>
      )}

      {/* Accessible Accordion FAQs Section */}
      {faqs.length > 0 && (
        <section className="pt-6 border-t border-border/80 space-y-3">
          <h2 className="font-extrabold text-base sm:text-lg text-foreground flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            <span>Frequently Asked Questions</span>
          </h2>

          <div className="divide-y divide-border/60">
            {faqs.map((f, i) => (
              <details
                key={i}
                open={i === 0}
                className="group py-3.5 text-sm"
              >
                <summary className="cursor-pointer font-bold text-foreground list-none flex items-center justify-between gap-2">
                  <span>{f.question}</span>
                  <span className="text-muted-foreground group-open:rotate-180 transition-transform">
                    ▾
                  </span>
                </summary>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Author Bio */}
      <section className="pt-6 border-t border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            About the Author
          </p>
          <h3 className="font-extrabold text-base text-foreground">
            <Link href={`/author/${post.author.id}`} className="hover:underline">
              {staffDisplayName(post.author)}
            </Link>
          </h3>
          {post.author.bio && (
            <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
              {post.author.bio}
            </p>
          )}
          {post.author.expertise?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {post.author.expertise.map((exp) => (
                <span
                  key={exp}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium"
                >
                  {exp}
                </span>
              ))}
            </div>
          )}
        </div>
        <Link
          href={`/author/${post.author.id}`}
          className="rounded-lg border px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/5 shrink-0"
        >
          View Author Articles
        </Link>
      </section>

      <FactReportWidget blogId={post.id} />

      <BlogEngagement
        blogId={post.id}
        initialData={
          engagement
            ? {
                ...engagement,
                viewer,
                comments: engagement.comments.map((comment) => ({
                  ...comment,
                  createdAt: comment.createdAt.toISOString(),
                })),
              }
            : undefined
        }
      />
        </div>

        {hasRelatedSidebar && <RelatedNewsSidebar articles={relatedNewsItems} />}
      </div>
    </div>
  );
}
