"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import type {
  AnalyticsRangeDays,
  SeoIntegrationStatus,
} from "@/lib/blog-seo/gsc-analytics";

function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function SeoAnalyticsDashboard({
  initialData,
}: {
  initialData: SeoIntegrationStatus;
}) {
  const [data, setData] = useState<SeoIntegrationStatus>(initialData);
  const [days, setDays] = useState<AnalyticsRangeDays>(initialData.days || 28);
  const [loading, setLoading] = useState(false);

  async function refresh(nextDays: AnalyticsRangeDays) {
    setDays(nextDays);
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/cms/blogs/seo-performance?days=${nextDays}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-card border rounded-2xl p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>Google Analytics, Search Console &amp; Content Performance</span>
          </h3>
          <p className="text-xs text-muted-foreground">
            Monitor active Google Tag ({data.trackingTag.gtmContainerId}), live GA4 &amp; Search Console metrics (when API credentials are set), and internal readership.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-background p-0.5 text-xs">
            {([7, 28, 90] as AnalyticsRangeDays[]).map((d) => (
              <button
                key={d}
                type="button"
                disabled={loading}
                onClick={() => void refresh(d)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  days === d
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh(days)}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <Link
            href="/admin/blogs"
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-accent"
          >
            Manage Blogs
          </Link>
        </div>
      </div>

      {/* Frontend Tag Verification Bar */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-emerald-950">
              Google Tag Installed in Public &lt;head&gt;:{" "}
              <code className="font-mono bg-white px-1.5 py-0.5 rounded border">
                {data.trackingTag.gtmContainerId}
              </code>
              {data.trackingTag.ga4MeasurementId && (
                <>
                  {" · GA4: "}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded border">
                    {data.trackingTag.ga4MeasurementId}
                  </code>
                </>
              )}
            </p>
            <p className="text-emerald-900/90">
              Active across all public pages with client-side SPA route-change tracking and lead enquiry conversion events (`generate_lead`).
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white uppercase tracking-wider shrink-0">
          Head Tag Active
        </span>
      </div>

      {/* Internal Readership & Lead Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-xl border bg-background p-3.5">
          <span className="text-muted-foreground">Published Articles</span>
          <p className="text-xl font-black mt-1">{data.internalAnalytics.publishedPosts}</p>
        </div>
        <div className="rounded-xl border bg-background p-3.5">
          <span className="text-muted-foreground">Reader Views</span>
          <p className="text-xl font-black mt-1">
            {data.internalAnalytics.totalViews.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl border bg-background p-3.5">
          <span className="text-muted-foreground">Unique Visitors</span>
          <p className="text-xl font-black mt-1">
            {data.internalAnalytics.totalVisitors.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl border bg-background p-3.5">
          <span className="text-muted-foreground">Student Enquiries</span>
          <p className="text-xl font-black mt-1 text-primary">
            {data.internalAnalytics.totalLeads.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl border bg-background p-3.5">
          <span className="text-muted-foreground">Reviews / Meta Alerts</span>
          <p className="text-xl font-black mt-1 text-amber-700">
            {data.internalAnalytics.overdueReviews +
              data.internalAnalytics.missingMetaCount +
              data.internalAnalytics.outdatedFlagged}
          </p>
        </div>
      </div>

      {/* External Google Integrations: GA4 & Search Console */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        {/* GA4 Card */}
        <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-sm text-foreground flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <span>Google Analytics 4 (Last {days}d)</span>
            </strong>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                data.ga4.metrics
                  ? "bg-emerald-100 text-emerald-800"
                  : data.ga4.configured
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
              }`}
            >
              {data.ga4.metrics
                ? "Live Connected"
                : data.ga4.configured
                  ? "API Error"
                  : "Not Connected"}
            </span>
          </div>

          <p className="text-muted-foreground leading-relaxed">{data.ga4.message}</p>
          {data.ga4.error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
              {data.ga4.error}
            </p>
          )}

          {data.ga4.metrics ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Active Users</span>
                  <p className="text-base font-black">
                    {data.ga4.metrics.activeUsers.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Page Views</span>
                  <p className="text-base font-black">
                    {data.ga4.metrics.pageViews.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Engaged Rate</span>
                  <p className="text-base font-black">{data.ga4.metrics.engagementRate}%</p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Avg Time</span>
                  <p className="text-base font-black">
                    {formatDuration(data.ga4.metrics.avgSessionDurationSec)}
                  </p>
                </div>
              </div>

              {data.ga4.metrics.topPages.length > 0 && (
                <div className="rounded-lg border bg-background overflow-hidden">
                  <div className="px-3 py-2 bg-muted/40 font-bold text-[11px] uppercase tracking-wider text-muted-foreground">
                    Top Pages (GA4)
                  </div>
                  <div className="divide-y max-h-52 overflow-y-auto">
                    {data.ga4.metrics.topPages.map((pg) => (
                      <div
                        key={pg.path}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{pg.title}</p>
                          <p className="text-[11px] text-muted-foreground font-mono truncate">
                            {pg.path}
                          </p>
                        </div>
                        <span className="font-bold shrink-0">
                          {pg.views.toLocaleString("en-IN")} views
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.ga4.metrics.devices.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {data.ga4.metrics.devices.map((dev) => (
                    <span
                      key={dev.device}
                      className="rounded-full border bg-background px-2.5 py-1 text-[11px] font-semibold capitalize"
                    >
                      {dev.device}: {dev.users.toLocaleString("en-IN")} users
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border bg-background p-3 space-y-1 text-[11px] text-muted-foreground">
              <p className="font-bold text-foreground">Server `.env` setup to pull GA4 reports:</p>
              <p>
                <code>GA4_PROPERTY_ID</code> (numeric property ID),{" "}
                <code>GA4_CLIENT_EMAIL</code>, <code>GA4_PRIVATE_KEY</code> (Google Service Account with Viewer access in GA4 Admin).
              </p>
            </div>
          )}
        </div>

        {/* Search Console Card */}
        <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-sm text-foreground flex items-center gap-1.5">
              <Search className="w-4 h-4 text-primary" />
              <span>Google Search Console (Last {days}d)</span>
            </strong>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                data.gsc.metrics
                  ? "bg-emerald-100 text-emerald-800"
                  : data.gsc.configured
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
              }`}
            >
              {data.gsc.metrics
                ? "Live Connected"
                : data.gsc.configured
                  ? "API Error"
                  : "Not Connected"}
            </span>
          </div>

          <p className="text-muted-foreground leading-relaxed">{data.gsc.message}</p>
          {data.gsc.error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
              {data.gsc.error}
            </p>
          )}

          {data.gsc.metrics ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Total Clicks</span>
                  <p className="text-base font-black">
                    {data.gsc.metrics.clicks.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Impressions</span>
                  <p className="text-base font-black">
                    {data.gsc.metrics.impressions.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Avg CTR</span>
                  <p className="text-base font-black">{data.gsc.metrics.ctr}%</p>
                </div>
                <div className="rounded-lg border bg-background p-2.5">
                  <span className="text-[11px] text-muted-foreground">Avg Position</span>
                  <p className="text-base font-black">{data.gsc.metrics.position}</p>
                </div>
              </div>

              {data.gsc.metrics.topQueries.length > 0 && (
                <div className="rounded-lg border bg-background overflow-hidden">
                  <div className="px-3 py-2 bg-muted/40 font-bold text-[11px] uppercase tracking-wider text-muted-foreground">
                    Top Search Queries
                  </div>
                  <div className="divide-y max-h-52 overflow-y-auto">
                    {data.gsc.metrics.topQueries.map((q) => (
                      <div
                        key={q.query}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold truncate">{q.query}</span>
                        <span className="text-[11px] text-muted-foreground shrink-0">
                          {q.clicks} clicks · {q.impressions} impr · pos {q.position}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border bg-background p-3 space-y-1 text-[11px] text-muted-foreground">
              <p className="font-bold text-foreground">Server `.env` setup for Search Console:</p>
              <p>
                <code>GSC_SITE_URL</code> (e.g. <code>https://yourdomain.com/</code> or{" "}
                <code>sc-domain:yourdomain.com</code>), <code>GSC_CLIENT_EMAIL</code>,{" "}
                <code>GSC_PRIVATE_KEY</code>.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Actionable Recommendations */}
      {data.recommendations.length > 0 && (
        <div className="space-y-2 border-t pt-4">
          <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" /> Articles Requiring Review or Metadata Action
          </h4>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {data.recommendations.map((rec) => (
              <div
                key={`${rec.blogId}-${rec.reason}`}
                className="rounded-lg border bg-background p-3 text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-foreground flex items-center gap-1.5">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rec.severity === "high" ? "text-red-600" : "text-amber-600"
                      }`}
                    />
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
  );
}
