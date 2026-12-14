import Link from "next/link";
import { BlogCoverImage } from "./BlogCoverImage";
import type { RelatedNewsSidebarItem } from "@/lib/related-blog-articles";

export function RelatedNewsSidebar({
  articles,
  heading = "Related News",
}: {
  articles: RelatedNewsSidebarItem[];
  heading?: string;
}) {
  if (!articles.length) return null;

  return (
    <aside
      aria-labelledby="related-news-sidebar-heading"
      className="lg:sticky lg:top-24 min-w-0"
    >
      <div className="rounded-2xl border bg-card p-5 shadow-2xs">
        <h2
          id="related-news-sidebar-heading"
          className="text-base sm:text-lg font-extrabold text-foreground pb-3 border-b border-border/80"
        >
          {heading}
        </h2>

        <div className="divide-y divide-border/70">
          {articles.map((article) => {
            const external = /^https?:\/\//i.test(article.href);
            return (
              <Link
                key={article.id}
                href={article.href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="group py-3.5 first:pt-3.5 last:pb-1 flex items-start justify-between gap-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="text-[13.5px] sm:text-sm font-bold leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-3">
                    {article.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{article.authorName}</span>
                    {article.publishedDate && (
                      <>
                        <span aria-hidden="true">•</span>
                        <time>{article.publishedDate}</time>
                      </>
                    )}
                  </p>
                </div>

                <div className="w-24 shrink-0 rounded-lg overflow-hidden border bg-muted/30">
                  <BlogCoverImage
                    src={article.imageUrl}
                    alt={article.title}
                    variant="card"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
