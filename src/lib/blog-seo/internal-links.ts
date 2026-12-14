import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import type { InternalLinkSuggestion } from "./types";

function norm(v: string): string {
  return v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function tokenOverlap(a: string, b: string): number {
  const stop = new Set([
    "the",
    "and",
    "for",
    "with",
    "in",
    "of",
    "to",
    "best",
    "top",
    "guide",
    "complete",
    "college",
    "colleges",
    "india",
    "admission",
    "admissions",
    "2026",
    "2027",
    "2028",
  ]);
  const setA = new Set(norm(a).split(" ").filter((t) => t.length > 2 && !stop.has(t)));
  const setB = new Set(norm(b).split(" ").filter((t) => t.length > 2 && !stop.has(t)));
  if (!setA.size || !setB.size) return 0;
  let shared = 0;
  for (const t of setA) if (setB.has(t)) shared++;
  return shared / Math.min(setA.size, setB.size);
}

export async function findInternalLinkSuggestions(params: {
  blogId?: string;
  title: string;
  topic?: string;
  contentHtml: string;
  existingSuggestions?: InternalLinkSuggestion[];
}): Promise<InternalLinkSuggestion[]> {
  const plainBody = norm(`${params.title} ${params.topic || ""} ${params.contentHtml.replace(/<[^>]*>/g, " ")}`);
  const existingUrls = new Set(
    Array.from(params.contentHtml.matchAll(/href=["']([^"']+)["']/gi), (m) => m[1]),
  );
  const byUrl = new Map<string, InternalLinkSuggestion>(
    (params.existingSuggestions || []).map((s) => [s.targetUrl, s]),
  );

  const [colleges, courses, exams, posts] = await Promise.all([
    db.college.findMany({
      where: { isPublished: true },
      select: { slug: true, name: true, shortName: true, city: true, state: true },
      take: 200,
    }),
    db.course.findMany({
      select: { slug: true, degree: true, fullName: true, stream: true },
      take: 100,
    }),
    db.exam.findMany({
      select: { slug: true, name: true },
      take: 100,
    }),
    db.blogPost.findMany({
      where: {
        status: "PUBLISHED",
        showOnWebsiteBlog: true,
        ...(params.blogId ? { id: { not: params.blogId } } : {}),
      },
      select: { id: true, slug: true, title: true, category: true },
      orderBy: { publishedAt: "desc" },
      take: 80,
    }),
  ]);

  const out: InternalLinkSuggestion[] = [...(params.existingSuggestions || [])];
  const pushIfNew = (item: InternalLinkSuggestion) => {
    if (byUrl.has(item.targetUrl) || existingUrls.has(item.targetUrl)) return;
    byUrl.set(item.targetUrl, item);
    out.push(item);
  };

  for (const c of colleges) {
    const url = `/college/${c.slug}`;
    const full = norm(c.name);
    const short = c.shortName ? norm(c.shortName) : "";
    const mentioned =
      (full.length >= 4 && plainBody.includes(full)) ||
      (short.length >= 3 && ` ${plainBody} `.includes(` ${short} `));
    if (mentioned || tokenOverlap(`${params.title} ${params.topic || ""}`, `${c.name} ${c.city} ${c.state}`) >= 0.6) {
      pushIfNew({
        id: randomUUID(),
        anchorText: `${c.name} (${c.city})`,
        targetTitle: c.name,
        targetType: "College",
        targetUrl: url,
        relevanceExplanation: mentioned
          ? `College name is referenced in the article content (${c.city}, ${c.state}).`
          : `Location and topic match published college in ${c.city}, ${c.state}.`,
        status: "SUGGESTED",
      });
    }
    if (out.length >= 25) break;
  }

  for (const ex of exams) {
    const url = `/exams/${ex.slug}`;
    const n = norm(ex.name);
    if (n.length >= 2 && ` ${plainBody} `.includes(` ${n} `)) {
      pushIfNew({
        id: randomUUID(),
        anchorText: `${ex.name} Exam Guide & Cutoffs`,
        targetTitle: ex.name,
        targetType: "Exam",
        targetUrl: url,
        relevanceExplanation: `Entrance exam '${ex.name}' is mentioned in the topic or article.`,
        status: "SUGGESTED",
      });
    }
  }

  for (const cr of courses) {
    const url = `/colleges?stream=${encodeURIComponent(cr.stream)}`;
    const deg = norm(cr.degree);
    const full = norm(cr.fullName);
    if (
      (deg.length >= 3 && ` ${plainBody} `.includes(` ${deg} `)) ||
      (full.length >= 5 && plainBody.includes(full))
    ) {
      pushIfNew({
        id: randomUUID(),
        anchorText: `${cr.degree} Colleges & Fees Directory`,
        targetTitle: cr.fullName || cr.degree,
        targetType: "Course",
        targetUrl: url,
        relevanceExplanation: `Matches course '${cr.degree}' discussed in the article.`,
        status: "SUGGESTED",
      });
    }
    if (out.length >= 32) break;
  }

  for (const post of posts) {
    const url = `/blog/${post.slug}`;
    const overlap = tokenOverlap(`${params.title} ${params.topic || ""}`, post.title);
    if (overlap >= 0.45) {
      pushIfNew({
        id: randomUUID(),
        anchorText: post.title,
        targetTitle: post.title,
        targetType: "BlogArticle",
        targetUrl: url,
        relevanceExplanation: `Related published guide (${Math.round(overlap * 100)}% topic alignment).`,
        status: "SUGGESTED",
      });
    }
    if (out.length >= 40) break;
  }

  return out.slice(0, 40);
}

export async function findDuplicateAndCannibalizationIssues(params: {
  blogId?: string;
  title: string;
  primaryFocusKeyword?: string;
}) {
  const titleNorm = norm(params.title);
  const kwNorm = norm(params.primaryFocusKeyword || "");
  if (!titleNorm && !kwNorm) {
    return { duplicateTitleMatch: null, cannibalizationMatches: [] as { id: string; slug: string; title: string; reason: string }[] };
  }

  const posts = await db.blogPost.findMany({
    where: params.blogId ? { id: { not: params.blogId } } : undefined,
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      contentStrategyJson: true,
    },
    take: 250,
  });

  let duplicateTitleMatch: { id: string; slug: string; title: string } | null = null;
  const cannibalizationMatches: { id: string; slug: string; title: string; reason: string }[] = [];

  for (const p of posts) {
    const otherTitleNorm = norm(p.title);
    if (titleNorm && otherTitleNorm === titleNorm) {
      duplicateTitleMatch = { id: p.id, slug: p.slug, title: p.title };
    }
    const otherPrimary = norm(
      String((p.contentStrategyJson as Record<string, unknown> | null)?.primaryFocusKeyword || ""),
    );
    if (kwNorm && otherPrimary && kwNorm === otherPrimary) {
      cannibalizationMatches.push({
        id: p.id,
        slug: p.slug,
        title: p.title,
        reason: `Targets the same primary focus keyword ("${params.primaryFocusKeyword}").`,
      });
    } else if (titleNorm && tokenOverlap(params.title, p.title) >= 0.72) {
      cannibalizationMatches.push({
        id: p.id,
        slug: p.slug,
        title: p.title,
        reason: "High title/topic overlap — differentiate search intent or link from this article.",
      });
    }
  }

  return {
    duplicateTitleMatch,
    cannibalizationMatches: cannibalizationMatches.slice(0, 6),
  };
}
