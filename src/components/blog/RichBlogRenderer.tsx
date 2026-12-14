"use client";

import { BlogTldrBox } from "./BlogTldrBox";
import { LiveBlogTicker, type LiveUpdateItem } from "./LiveBlogTicker";
import { EmbeddedCollegeCTA } from "./EmbeddedCollegeCTA";
import { useEffect, useState } from "react";
import { BlogProse } from "./BlogProse";
import { cleanBlogBody, normalizeBlogBlocks } from "@/lib/blog-content";

interface RichBlogRendererProps {
  content: string;
  tldrSummary?: string[];
  tocEnabled?: boolean;
  isLiveBlog?: boolean;
  liveUpdates?: LiveUpdateItem[];
  relatedCollege?: {
    id: string;
    slug: string;
    name: string;
    city: string;
    state: string;
    nirfRank?: number | null;
    ratingOverall: number;
    logoUrl?: string | null;
  } | null;
  blogId: string;
}

export function RichBlogRenderer({
  content,
  tldrSummary,
  tocEnabled = true,
  isLiveBlog,
  liveUpdates,
  relatedCollege,
  blogId,
}: RichBlogRendererProps) {
  const normalizedContent = normalizeBlogBlocks(content);
  const [embedded, setEmbedded] = useState<NonNullable<RichBlogRendererProps["relatedCollege"]>[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const slugs = Array.from(normalizedContent.matchAll(/<EmbeddedCollegeCTA\s+slug=["']([^"']+)["'][^>]*\/>/g), match => match[1]);
    setEmbedded([]);
    Promise.all(Array.from(new Set(slugs)).map(async slug => {
      const response = await fetch(`/api/v1/colleges/by-slug/${encodeURIComponent(slug)}`, { signal: controller.signal });
      return response.ok ? (await response.json()).college : null;
    })).then(items => { if (!controller.signal.aborted) setEmbedded(items.filter(Boolean)); }).catch(() => {});
    return () => controller.abort();
  }, [normalizedContent]);

  const linkedColleges = [
    ...(relatedCollege && !embedded.some((c) => c.id === relatedCollege.id)
      ? [relatedCollege]
      : []),
    ...embedded,
  ];

  return (
    <article className="w-full min-w-0 space-y-6">
      {/* 1. TL;DR Summary if present */}
      {tldrSummary && tldrSummary.length > 0 && (
        <BlogTldrBox bullets={tldrSummary} />
      )}

      {/* 2. Live Ticker for Exam Results / Live Feeds */}
      {isLiveBlog && liveUpdates && liveUpdates.length > 0 && (
        <LiveBlogTicker updates={liveUpdates} />
      )}

      {/* 3. Article Main Body (with Dynamic In-Page TOC) */}
      <BlogProse content={cleanBlogBody(content)} tocEnabled={tocEnabled} />

      {/* 4. Seamlessly Integrated Referenced Colleges */}
      {linkedColleges.length > 0 && (
        <section className="pt-6 border-t border-border/80 space-y-2">
          <h2 className="font-extrabold text-base sm:text-lg text-foreground">
            Institutions Featured in This Guide
          </h2>
          <div className="divide-y divide-border/60">
            {linkedColleges.map((college) => (
              <EmbeddedCollegeCTA key={college.id} college={college} blogId={blogId} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

