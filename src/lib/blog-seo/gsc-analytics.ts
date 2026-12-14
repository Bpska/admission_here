import { db } from "@/lib/db";

export interface SeoIntegrationStatus {
  gsc: {
    configured: boolean;
    siteUrl: string | null;
    message: string;
  };
  ga4: {
    configured: boolean;
    propertyId: string | null;
    message: string;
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
  };
  recommendations: {
    blogId: string;
    title: string;
    slug: string;
    reason: string;
    severity: "high" | "medium";
  }[];
}

export async function getSeoPerformanceOverview(): Promise<SeoIntegrationStatus> {
  const gscSite = process.env.GSC_SITE_URL || null;
  const gscKey = process.env.GSC_CLIENT_EMAIL && process.env.GSC_PRIVATE_KEY;
  const ga4Property = process.env.GA4_PROPERTY_ID || null;
  const ga4Creds = process.env.GA4_CLIENT_EMAIL && process.env.GA4_PRIVATE_KEY;

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const currentYear = now.getFullYear();

  const [posts, totalViews, visitGroups] = await Promise.all([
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

  return {
    gsc: {
      configured: Boolean(gscSite && gscKey),
      siteUrl: gscSite,
      message:
        gscSite && gscKey
          ? `Google Search Console integration configured for ${gscSite}.`
          : "Google Search Console is not connected. Set GSC_SITE_URL, GSC_CLIENT_EMAIL, and GSC_PRIVATE_KEY on the server to pull verified Search Impressions, Clicks, CTR, and Average Position. No placeholder metrics are fabricated.",
    },
    ga4: {
      configured: Boolean(ga4Property && ga4Creds),
      propertyId: ga4Property,
      message:
        ga4Property && ga4Creds
          ? `Google Analytics 4 configured (Property ID ${ga4Property}).`
          : "Google Analytics 4 is not connected. Set GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, and GA4_PRIVATE_KEY on the server to display external GA4 engagement sessions alongside internal blog readership metrics.",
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
    },
    recommendations: recommendations.slice(0, 30),
  };
}
