import { createSign } from "node:crypto";
import { db } from "@/lib/db";

export type AnalyticsRangeDays = 7 | 28 | 90;

export interface Ga4LiveMetrics {
  pageViews: number;
  activeUsers: number;
  sessions: number;
  engagedSessions: number;
  engagementRate: number;
  avgSessionDurationSec: number;
  eventCount: number;
  topPages: {
    path: string;
    title: string;
    views: number;
    users: number;
    engagedSessions: number;
  }[];
  devices: {
    device: string;
    users: number;
    views: number;
  }[];
}

export interface GscLiveMetrics {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: {
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }[];
  topPages: {
    page: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }[];
}

export interface SeoIntegrationStatus {
  days: AnalyticsRangeDays;
  trackingTag: {
    gtmContainerId: string;
    ga4MeasurementId: string | null;
    installedInHead: boolean;
  };
  gsc: {
    configured: boolean;
    siteUrl: string | null;
    message: string;
    error: string | null;
    metrics: GscLiveMetrics | null;
  };
  ga4: {
    configured: boolean;
    propertyId: string | null;
    message: string;
    error: string | null;
    metrics: Ga4LiveMetrics | null;
  };
  internalAnalytics: {
    publishedPosts: number;
    draftPosts: number;
    scheduledPosts: number;
    overdueReviews: number;
    upcomingReviews: number;
    outdatedFlagged: number;
    missingMetaCount: number;
    potentiallyExpiredYearCount: number;
    totalViews: number;
    totalVisitors: number;
    totalLeads: number;
  };
  recommendations: {
    blogId: string;
    title: string;
    slug: string;
    reason: string;
    severity: "high" | "medium";
  }[];
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function normalizePrivateKey(raw: string): string {
  return raw.trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n");
}

async function getGoogleServiceAccessToken(
  clientEmail: string,
  privateKeyRaw: string,
  scope: string,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: clientEmail.trim(),
      scope,
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    }),
  );
  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64Url(signer.sign(normalizePrivateKey(privateKeyRaw)));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signingInput}.${signature}`,
    }),
    signal: AbortSignal.timeout(6000),
  });

  const data = await res.json();
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || `OAuth failed (${res.status})`);
  }
  return String(data.access_token);
}

async function fetchGa4LiveMetrics(
  propertyIdRaw: string,
  clientEmail: string,
  privateKey: string,
  days: AnalyticsRangeDays,
): Promise<Ga4LiveMetrics> {
  const propertyId = propertyIdRaw.trim().replace(/^properties\//, "");
  const token = await getGoogleServiceAccessToken(
    clientEmail,
    privateKey,
    "https://www.googleapis.com/auth/analytics.readonly",
  );
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`;
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "today" }];

  const runReport = async (body: Record<string, unknown>) => {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ dateRanges, ...body }),
      signal: AbortSignal.timeout(7000),
    });
    const json = await r.json();
    if (!r.ok) {
      throw new Error(json?.error?.message || `GA4 API error (${r.status})`);
    }
    return json;
  };

  const [summaryRes, pagesRes, devicesRes] = await Promise.all([
    runReport({
      metrics: [
        { name: "screenPageViews" },
        { name: "activeUsers" },
        { name: "sessions" },
        { name: "engagedSessions" },
        { name: "engagementRate" },
        { name: "averageSessionDuration" },
        { name: "eventCount" },
      ],
    }),
    runReport({
      dimensions: [{ name: "pagePath" }, { name: "pageTitle" }],
      metrics: [
        { name: "screenPageViews" },
        { name: "activeUsers" },
        { name: "engagedSessions" },
      ],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: 10,
    }),
    runReport({
      dimensions: [{ name: "deviceCategory" }],
      metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      limit: 5,
    }),
  ]);

  const sVals: Array<{ value?: string }> = summaryRes?.rows?.[0]?.metricValues || [];
  const num = (v?: { value?: string }) => Number(v?.value || 0);

  return {
    pageViews: Math.round(num(sVals[0])),
    activeUsers: Math.round(num(sVals[1])),
    sessions: Math.round(num(sVals[2])),
    engagedSessions: Math.round(num(sVals[3])),
    engagementRate: Number((num(sVals[4]) * 100).toFixed(1)),
    avgSessionDurationSec: Math.round(num(sVals[5])),
    eventCount: Math.round(num(sVals[6])),
    topPages: (pagesRes?.rows || []).map((row: any) => ({
      path: row.dimensionValues?.[0]?.value || "/",
      title: row.dimensionValues?.[1]?.value || "(Untitled)",
      views: Math.round(num(row.metricValues?.[0])),
      users: Math.round(num(row.metricValues?.[1])),
      engagedSessions: Math.round(num(row.metricValues?.[2])),
    })),
    devices: (devicesRes?.rows || []).map((row: any) => ({
      device: row.dimensionValues?.[0]?.value || "unknown",
      users: Math.round(num(row.metricValues?.[0])),
      views: Math.round(num(row.metricValues?.[1])),
    })),
  };
}

async function fetchGscLiveMetrics(
  siteUrl: string,
  clientEmail: string,
  privateKey: string,
  days: AnalyticsRangeDays,
): Promise<GscLiveMetrics> {
  const token = await getGoogleServiceAccessToken(
    clientEmail,
    privateKey,
    "https://www.googleapis.com/auth/webmasters.readonly",
  );
  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl.trim())}/searchAnalytics/query`;

  const end = new Date();
  const start = new Date(end.getTime() - days * 86400000);
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const queryGsc = async (dimensions: string[], rowLimit: number) => {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ startDate, endDate, dimensions, rowLimit }),
      signal: AbortSignal.timeout(7000),
    });
    const json = await r.json();
    if (!r.ok) {
      throw new Error(json?.error?.message || `Search Console API error (${r.status})`);
    }
    return Array.isArray(json?.rows) ? json.rows : [];
  };

  const [totalsRows, queryRows, pageRows] = await Promise.all([
    queryGsc([], 1),
    queryGsc(["query"], 10),
    queryGsc(["page"], 10),
  ]);

  const tot = totalsRows[0] || {};
  return {
    clicks: Math.round(Number(tot.clicks || 0)),
    impressions: Math.round(Number(tot.impressions || 0)),
    ctr: Number((Number(tot.ctr || 0) * 100).toFixed(2)),
    position: Number(Number(tot.position || 0).toFixed(1)),
    topQueries: queryRows.map((r: any) => ({
      query: r.keys?.[0] || "",
      clicks: Math.round(Number(r.clicks || 0)),
      impressions: Math.round(Number(r.impressions || 0)),
      ctr: Number((Number(r.ctr || 0) * 100).toFixed(2)),
      position: Number(Number(r.position || 0).toFixed(1)),
    })),
    topPages: pageRows.map((r: any) => ({
      page: r.keys?.[0] || "",
      clicks: Math.round(Number(r.clicks || 0)),
      impressions: Math.round(Number(r.impressions || 0)),
      ctr: Number((Number(r.ctr || 0) * 100).toFixed(2)),
      position: Number(Number(r.position || 0).toFixed(1)),
    })),
  };
}

export async function getSeoPerformanceOverview(
  days: AnalyticsRangeDays = 28,
): Promise<SeoIntegrationStatus> {
  const gtmContainerId = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-KKLVJP8K";
  const ga4MeasurementId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim() || null;

  const gscSite = process.env.GSC_SITE_URL?.trim() || null;
  const gscEmail = process.env.GSC_CLIENT_EMAIL?.trim() || "";
  const gscKey = process.env.GSC_PRIVATE_KEY?.trim() || "";

  const ga4Property = process.env.GA4_PROPERTY_ID?.trim() || null;
  const ga4Email = process.env.GA4_CLIENT_EMAIL?.trim() || "";
  const ga4Key = process.env.GA4_PRIVATE_KEY?.trim() || "";

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const currentYear = now.getFullYear();

  const [posts, totalViews, visitGroups, totalLeads] = await Promise.all([
    db.blogPost.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        metaTitle: true,
        metaDescription: true,
        nextReviewAt: true,
        outdatedFlag: true,
        noIndex: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 250,
    }),
    db.blogVisit.aggregate({ _sum: { viewCount: true } }),
    db.blogVisit.groupBy({ by: ["visitorHash"] }),
    db.lead.count(),
  ]);

  let overdueReviews = 0;
  let upcomingReviews = 0;
  let outdatedFlagged = 0;
  let missingMetaCount = 0;
  let potentiallyExpiredYearCount = 0;
  const recommendations: SeoIntegrationStatus["recommendations"] = [];

  for (const post of posts) {
    if (post.outdatedFlag) {
      outdatedFlagged++;
      recommendations.push({
        blogId: post.id,
        title: post.title,
        slug: post.slug,
        reason: "Marked as containing outdated information — review and update official facts.",
        severity: "high",
      });
    }
    if (post.nextReviewAt) {
      if (post.nextReviewAt <= now) {
        overdueReviews++;
        recommendations.push({
          blogId: post.id,
          title: post.title,
          slug: post.slug,
          reason: `Scheduled content review was due on ${post.nextReviewAt.toLocaleDateString("en-IN")}.`,
          severity: "high",
        });
      } else if (post.nextReviewAt <= nextWeek) {
        upcomingReviews++;
      }
    }
    if (post.status === "PUBLISHED" && (!post.metaTitle?.trim() || !post.metaDescription?.trim())) {
      missingMetaCount++;
      recommendations.push({
        blogId: post.id,
        title: post.title,
        slug: post.slug,
        reason: "Published article is missing custom SEO meta title or meta description.",
        severity: "medium",
      });
    }
    const years = Array.from(post.title.matchAll(/\b(20\d{2})\b/g), (m) => Number(m[1]));
    if (years.length && Math.max(...years) < currentYear && post.status === "PUBLISHED") {
      potentiallyExpiredYearCount++;
      recommendations.push({
        blogId: post.id,
        title: post.title,
        slug: post.slug,
        reason: `Title references past year (${Math.max(...years)}) — verify if an academic session update is needed.`,
        severity: "medium",
      });
    }
  }

  const gscConfigured = Boolean(gscSite && gscEmail && gscKey);
  const ga4Configured = Boolean(ga4Property && ga4Email && ga4Key);

  let gscMetrics: GscLiveMetrics | null = null;
  let gscError: string | null = null;
  let ga4Metrics: Ga4LiveMetrics | null = null;
  let ga4Error: string | null = null;

  await Promise.all([
    gscConfigured
      ? fetchGscLiveMetrics(gscSite!, gscEmail, gscKey, days)
          .then((m) => {
            gscMetrics = m;
          })
          .catch((e: unknown) => {
            gscError = e instanceof Error ? e.message : "Failed to fetch Search Console data.";
          })
      : Promise.resolve(),
    ga4Configured
      ? fetchGa4LiveMetrics(ga4Property!, ga4Email, ga4Key, days)
          .then((m) => {
            ga4Metrics = m;
          })
          .catch((e: unknown) => {
            ga4Error = e instanceof Error ? e.message : "Failed to fetch GA4 data.";
          })
      : Promise.resolve(),
  ]);

  return {
    days,
    trackingTag: {
      gtmContainerId,
      ga4MeasurementId,
      installedInHead: true,
    },
    gsc: {
      configured: gscConfigured,
      siteUrl: gscSite,
      error: gscError,
      metrics: gscMetrics,
      message: gscConfigured
        ? gscError
          ? `Search Console credentials configured for ${gscSite}, but API request returned an error.`
          : `Connected live to Google Search Console (${gscSite}).`
        : "Google Search Console API is not connected yet. Add GSC_SITE_URL, GSC_CLIENT_EMAIL, and GSC_PRIVATE_KEY on the server to display Impressions, Clicks, CTR, and Top Queries here.",
    },
    ga4: {
      configured: ga4Configured,
      propertyId: ga4Property,
      error: ga4Error,
      metrics: ga4Metrics,
      message: ga4Configured
        ? ga4Error
          ? `GA4 credentials configured (Property ${ga4Property}), but API request returned an error.`
          : `Connected live to Google Analytics 4 (Property ${ga4Property}).`
        : "Website tag GTM-KKLVJP8K is active in <head>. To pull live GA4 charts & engagement numbers into this admin dashboard, set GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, and GA4_PRIVATE_KEY in your server environment.",
    },
    internalAnalytics: {
      publishedPosts: posts.filter((p) => p.status === "PUBLISHED").length,
      draftPosts: posts.filter((p) => p.status === "DRAFT").length,
      scheduledPosts: posts.filter((p) => p.status === "SCHEDULED").length,
      overdueReviews,
      upcomingReviews,
      outdatedFlagged,
      missingMetaCount,
      potentiallyExpiredYearCount,
      totalViews: totalViews._sum.viewCount || 0,
      totalVisitors: visitGroups.length,
      totalLeads,
    },
    recommendations: recommendations.slice(0, 30),
  };
}
