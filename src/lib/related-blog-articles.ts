import { blogPreviewImage, safeBlogImageUrl } from "./blog-image-display";
import { BlogPost, Prisma } from "@prisma/client";
import { db } from "./db";
import { getCollegeBlogPosts } from "./college-blogs";
import { blogArticleHref } from "./blog-content";
import { suggestionKeywords } from "./blog-suggestions";
import { blogCategoryLabel, type InternalLinksData, type RelatedNewsLinkItem } from "./blog-seo/types";
import { staffDisplayName } from "./staff-display";

export interface RelatedNewsSidebarItem {
  id: string;
  title: string;
  href: string;
  imageUrl?: string | null;
  authorName: string;
  publishedDate: string;
  description?: string | null;
  category: string;
}

export function formatRelatedNewsDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function sanitizeRelatedHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
    return null;
  } catch {
    // Allow plain slug string
    if (/^[a-z0-9-]+$/i.test(trimmed)) return `/blog/${trimmed}`;
    return null;
  }
}

export function extractBlogSlugFromLink(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  }
  pathname = pathname.split(/[?#]/)[0].replace(/\/+$/, "");
  const blogMatch = pathname.match(/^\/blog\/([^/]+)$/i);
  if (blogMatch) return decodeURIComponent(blogMatch[1]);
  const collegeBlogMatch = pathname.match(/^\/college\/[^/]+\/blogs\/([^/]+)$/i);
  if (collegeBlogMatch) return decodeURIComponent(collegeBlogMatch[1]);
  if (/^[a-z0-9-]+$/i.test(pathname)) return pathname;
  return null;
}

function fallbackTitleFromUrl(url: string): string {
  const slug = extractBlogSlugFromLink(url);
  if (slug) {
    return slug
      .split("-")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
  return url;
}

export async function relatedBlogArticles(
  post: BlogPost,
  college: { id: string; slug: string } | null,
  client: Prisma.TransactionClient = db,
  limit = 5,
): Promise<RelatedNewsSidebarItem[]> {
  const candidates = college
    ? await getCollegeBlogPosts(
        college,
        { status: "PUBLISHED", showOnWebsiteBlog: false, id: { not: post.id } },
        client,
      )
    : await client.blogPost.findMany({
        where: {
          status: "PUBLISHED",
          showOnWebsiteBlog: true,
          id: { not: post.id },
          OR: [
            { category: post.category },
            ...(post.tags.length ? [{ tags: { hasSome: post.tags } }] : []),
          ],
        },
        include: { author: { select: { name: true, designation: true } } },
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        take: 40,
      });

  // Ensure college blogs also include author info when available, or batch fill if needed
  const keywords = new Set(suggestionKeywords(post.title));
  const tags = new Set(post.tags.map((tag) => tag.toLowerCase()));
  const ranked = candidates
    .map((candidate) => ({
      candidate,
      score:
        (candidate.category === post.category ? 5 : 0) +
        candidate.tags.filter((tag) => tags.has(tag.toLowerCase())).length * 3 +
        suggestionKeywords(candidate.title).filter((word) => keywords.has(word)).length,
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.candidate.publishedAt?.getTime() || b.candidate.createdAt.getTime()) -
          (a.candidate.publishedAt?.getTime() || a.candidate.createdAt.getTime()),
    )
    .slice(0, limit);

  // If fewer than limit category matches on website blog, pad with latest published posts
  let finalCandidates = ranked.map((r) => r.candidate);
  if (!college && finalCandidates.length < limit) {
    const excludeIds = [post.id, ...finalCandidates.map((c) => c.id)];
    const extra = await client.blogPost.findMany({
      where: { status: "PUBLISHED", showOnWebsiteBlog: true, id: { notIn: excludeIds } },
      include: { author: { select: { name: true, designation: true } } },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit - finalCandidates.length,
    });
    finalCandidates = [...finalCandidates, ...extra];
  }

  return finalCandidates.map((candidate) => {
    const withAuthor = candidate as BlogPost & {
      author?: { name: string; designation?: string | null } | null;
    };
    return {
      id: candidate.id,
      title: candidate.title,
      imageUrl: blogPreviewImage(candidate),
      description: candidate.metaDescription,
      href: blogArticleHref(candidate, college?.slug),
      category: blogCategoryLabel(candidate),
      authorName: withAuthor.author ? staffDisplayName(withAuthor.author) : "Admission Here",
      publishedDate: formatRelatedNewsDate(candidate.publishedAt || candidate.createdAt),
    };
  });
}

export async function resolveRelatedNewsSidebar(
  post: BlogPost,
  college: { id: string; slug: string } | null,
  client: Prisma.TransactionClient = db,
): Promise<RelatedNewsSidebarItem[]> {
  const linksData = (post.internalLinksJson as InternalLinksData | null) || null;
  const manualLinks: RelatedNewsLinkItem[] = Array.isArray(linksData?.relatedNewsLinks)
    ? linksData!.relatedNewsLinks!.filter((item) => item && typeof item.url === "string" && item.url.trim())
    : [];
  const legacyIds = Array.isArray(linksData?.relatedBlogIds)
    ? linksData!.relatedBlogIds!.filter((id) => typeof id === "string" && id.trim() && id !== post.id)
    : [];

  if (manualLinks.length === 0 && legacyIds.length === 0) {
    return relatedBlogArticles(post, college, client, 5);
  }

  const slugs = Array.from(
    new Set(manualLinks.map((l) => extractBlogSlugFromLink(l.url)).filter((s): s is string => Boolean(s))),
  );

  const matchedPosts =
    slugs.length > 0 || legacyIds.length > 0
      ? await client.blogPost.findMany({
          where: {
            OR: [
              ...(slugs.length > 0 ? [{ slug: { in: slugs } }] : []),
              ...(legacyIds.length > 0 ? [{ id: { in: legacyIds } }] : []),
            ],
          },
          include: {
            author: { select: { name: true, designation: true } },
            relatedCollege: { select: { slug: true } },
          },
        })
      : [];

  const bySlug = new Map(matchedPosts.map((p) => [p.slug.toLowerCase(), p]));
  const byId = new Map(matchedPosts.map((p) => [p.id, p]));

  const resolved: RelatedNewsSidebarItem[] = [];
  const seenKeys = new Set<string>();

  for (const item of manualLinks) {
    const safeHref = sanitizeRelatedHref(item.url);
    if (!safeHref) continue;
    const slug = extractBlogSlugFromLink(item.url)?.toLowerCase();
    const matched = slug ? bySlug.get(slug) : undefined;
    if (matched && matched.id === post.id) continue;

    const canonicalHref = matched
      ? blogArticleHref(matched, matched.relatedCollege?.slug || college?.slug)
      : safeHref;
    const dedupeKey = matched ? matched.id : canonicalHref;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    resolved.push({
      id: item.id || dedupeKey,
      title: item.title?.trim() || matched?.title || fallbackTitleFromUrl(item.url),
      href: canonicalHref,
      imageUrl: safeBlogImageUrl(item.imageUrl) || (matched ? blogPreviewImage(matched) : null),
      authorName:
        item.authorName?.trim() ||
        (matched?.author ? staffDisplayName(matched.author) : "Admission Here"),
      publishedDate:
        item.publishedDate?.trim() ||
        (matched ? formatRelatedNewsDate(matched.publishedAt || matched.createdAt) : ""),
      description: matched?.metaDescription || null,
      category: matched ? blogCategoryLabel(matched) : "Related Article",
    });
  }

  for (const relId of legacyIds) {
    const matched = byId.get(relId);
    if (!matched || matched.id === post.id || seenKeys.has(matched.id)) continue;
    seenKeys.add(matched.id);
    resolved.push({
      id: matched.id,
      title: matched.title,
      href: blogArticleHref(matched, matched.relatedCollege?.slug || college?.slug),
      imageUrl: blogPreviewImage(matched),
      authorName: matched.author ? staffDisplayName(matched.author) : "Admission Here",
      publishedDate: formatRelatedNewsDate(matched.publishedAt || matched.createdAt),
      description: matched.metaDescription,
      category: blogCategoryLabel(matched),
    });
  }

  return resolved;
}
