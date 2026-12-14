import Link from "next/link";
import { db } from "@/lib/db";
import { Globe, Cpu, CheckCircle2, RefreshCw, ExternalLink, Code, AlertTriangle, BarChart3 } from "lucide-react";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { StaffAccessDenied } from "@/components/admin/StaffAccessDenied";
import { getSeoPerformanceOverview } from "@/lib/blog-seo/gsc-analytics";

export const revalidate = 0;

export default async function AdminSeoGeoPage() {
  const access = await checkAdminAccess("seo-geo");
  if (!access.allowed) {
    return (
      <StaffAccessDenied
        featureName="SEO & GEO Engine"
        allowedFeatures={access.permissions}
      />
    );
  }

  const [collegeCount, blogCount, seoOverview] = await Promise.all([
    db.college.count({ where: { isPublished: true } }),
    db.blogPost.count({ where: { status: "PUBLISHED", noIndex: false } }),
    getSeoPerformanceOverview(),
  ]);

  const totalSitemapUrls = collegeCount * 10 + blogCount + 10;

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          SEO & Generative Engine Optimization (GEO) Control Panel
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Monitor search crawler readiness, dynamic JSON-LD schema graphs, sharded XML sitemaps, and /llms.txt AI crawler feeds.
        </p>
      </div>

      {/* Grid: 3 Major Feeds */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: /llms.txt */}
        <div className="p-6 rounded-2xl border bg-card shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 uppercase">
                AI Agent Manifest
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-purple-600" />
              <span>/llms.txt Knowledge Feed</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Standardized plain-text manifest crawled by Perplexity, ChatGPT, Claude, and Gemini for direct citation.
            </p>
          </div>

          <div className="pt-3 border-t">
            <a
              href="/llms.txt"
              target="_blank"
              className="w-full py-2 rounded-lg border bg-background hover:bg-accent font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Inspect /llms.txt</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Card 2: /llms-full.txt */}
        <div className="p-6 rounded-2xl border bg-card shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 uppercase">
                AEO Deep Markdown
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>/llms-full.txt (AEO)</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Extended structured knowledge base containing cutoffs, fees, and verified placement records for LLM fine-tuning and RAG.
            </p>
          </div>

          <div className="pt-3 border-t">
            <a
              href="/llms-full.txt"
              target="_blank"
              className="w-full py-2 rounded-lg border bg-background hover:bg-accent font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Inspect /llms-full.txt</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Card 3: Sharded XML Sitemap */}
        <div className="p-6 rounded-2xl border bg-card shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase">
                Googlebot / Bingbot
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-1.5">
              <Code className="w-4 h-4 text-emerald-600" />
              <span>Dynamic XML Sitemap</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Automated sharding across colleges, 9 profile sub-tabs, entrance exams, and editorial blogs ({totalSitemapUrls} URLs).
            </p>
          </div>

          <div className="pt-3 border-t">
            <a
              href="/sitemap.xml"
              target="_blank"
              className="w-full py-2 rounded-lg border bg-background hover:bg-accent font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View sitemap.xml</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Schema.org Status Breakdown */}
      <div className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-base text-foreground">
          Automated Schema.org JSON-LD Graphs Verified
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl border bg-muted/20 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">CollegeOrUniversity Graph</strong>
              <p className="text-muted-foreground mt-0.5">
                Injected on /college/[slug] with postal address, aggregate ratings, logo, and NIRF rankings.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border bg-muted/20 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">Course & Tuition Offers Graph</strong>
              <p className="text-muted-foreground mt-0.5">
                Injected on /courses-fees with INR tuition pricing, duration (P4Y), and degree specifications.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border bg-muted/20 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">NewsArticle Graph</strong>
              <p className="text-muted-foreground mt-0.5">
                Injected on all /blog/[slug] pages with author credentials, publisher logo, and publication dates.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border bg-muted/20 flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground block">FAQPage & BreadcrumbList Graph</strong>
              <p className="text-muted-foreground mt-0.5">
                Injected across college Q&A tabs, exam hubs, and blog FAQs for Google Rich Snippet SERP expansion.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Blog SEO Performance & Content Freshness Dashboard */}
      <div className="bg-card border rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <span>Blog SEO Performance, Freshness &amp; Analytics Integrations</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Track internal readership, overdue article reviews, metadata coverage, and external Search Console / GA4 setup.
            </p>
          </div>
          <Link
            href="/admin/blogs"
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-accent"
          >
            Manage Blog Articles
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border bg-background p-3.5">
            <span className="text-muted-foreground">Published Articles</span>
            <p className="text-xl font-black mt-1">{seoOverview.internalAnalytics.publishedPosts}</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <span className="text-muted-foreground">Total Reader Views</span>
            <p className="text-xl font-black mt-1">{seoOverview.internalAnalytics.totalViews.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <span className="text-muted-foreground">Overdue Reviews</span>
            <p className="text-xl font-black mt-1 text-amber-700">{seoOverview.internalAnalytics.overdueReviews}</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <span className="text-muted-foreground">Missing Meta / Outdated</span>
            <p className="text-xl font-black mt-1 text-red-700">
              {seoOverview.internalAnalytics.missingMetaCount + seoOverview.internalAnalytics.outdatedFlagged}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border bg-muted/20 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <strong className="text-foreground">Google Search Console</strong>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${seoOverview.gsc.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {seoOverview.gsc.configured ? "Configured" : "Not Connected"}
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">{seoOverview.gsc.message}</p>
          </div>
          <div className="rounded-xl border bg-muted/20 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <strong className="text-foreground">Google Analytics 4</strong>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${seoOverview.ga4.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {seoOverview.ga4.configured ? "Configured" : "Not Connected"}
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">{seoOverview.ga4.message}</p>
          </div>
        </div>

        {seoOverview.recommendations.length > 0 && (
          <div className="space-y-2 border-t pt-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Articles Requiring Review or Metadata Action
            </h4>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {seoOverview.recommendations.map((rec) => (
                <div
                  key={`${rec.blogId}-${rec.reason}`}
                  className="rounded-lg border bg-background p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-foreground flex items-center gap-1.5">
                      <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${rec.severity === "high" ? "text-red-600" : "text-amber-600"}`} />
                      <span className="truncate">{rec.title}</span>
                    </p>
                    <p className="text-muted-foreground">{rec.reason}</p>
                  </div>
                  <Link
                    href={`/admin/blogs/${rec.blogId}/edit`}
                    className="rounded-md border px-2.5 py-1 font-semibold text-primary hover:bg-primary/5 shrink-0"
                  >
                    Open Editor
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

