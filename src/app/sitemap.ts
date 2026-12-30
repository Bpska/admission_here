import { canonicalBlogHref } from "@/lib/blog-destination";
import { programChoices, collegeProgramHref } from "@/lib/college-programs";
import type { MetadataRoute } from "next";
import { getCustomNavbarFilters } from "@/lib/custom-navbar-filters";
import { getLiveSeoDirectoryPages } from "@/lib/seo-directory";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://admissionhere.in").replace(/\/+$/, "");

  const [exams, liveSeoPages, colleges, blogs, customSections] = await Promise.all([
    db.exam.findMany({ select: { slug: true } }),
    getLiveSeoDirectoryPages(),
    db.college.findMany({
      where: { isPublished: true },
      select: {
        slug: true,
        updatedAt: true,
        courses: { select: { course: { select: { degree: true, fullName: true, stream: true } } } },
      },
    }),
    db.blogPost.findMany({
      where: { status: "PUBLISHED", noIndex: false },
      select: { slug: true, updatedAt: true, showOnWebsiteBlog: true, contentMdx: true, relatedCollegeId: true },
    }),
    getCustomNavbarFilters(true),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/colleges`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...(exams[0]
      ? [
          {
            url: `${baseUrl}/college-predictor/${exams[0].slug}`,
            lastModified: new Date(),
            changeFrequency: "weekly" as const,
            priority: 0.85,
          },
        ]
      : []),
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
  ];

  // Live (>= 3 real colleges) State, Place, and Course+Place SEO landing pages
  const seoDirectoryRoutes: MetadataRoute.Sitemap = liveSeoPages.map((p) => ({
    url: `${baseUrl}${p.href}`,
    lastModified: p.lastUpdated,
    changeFrequency: "daily" as const,
    priority: p.kind === "state" || p.kind === "place" ? 0.95 : 0.9,
  }));

  // Canonical college routes + sub-tabs (avoid duplicating /colleges/<slug>)
  const collegeTabs = [
    "",
    "/courses-fees",
    "/admission",
    "/placements",
    "/gallery",
    "/reviews",
    "/qna",
    "/blogs",
  ];

  const collegeRoutes: MetadataRoute.Sitemap = colleges.flatMap((c) =>
    collegeTabs.map((tab) => ({
      url: `${baseUrl}/college/${c.slug}${tab}`,
      lastModified: c.updatedAt,
      changeFrequency: tab === "" ? ("daily" as const) : ("weekly" as const),
      priority: tab === "" ? 0.9 : 0.7,
    })),
  );

  const programmeRoutes: MetadataRoute.Sitemap = colleges.flatMap((college) =>
    programChoices(college.courses).flatMap((program) =>
      ["", "courses-fees", "admission", "placements", "reviews"].map((tab) => ({
        url: `${baseUrl}${collegeProgramHref(college.slug, program.key, tab)}`,
        lastModified: college.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ),
  );

  const blogRoutes: MetadataRoute.Sitemap = [];
  for (const blog of blogs) {
    const href = await canonicalBlogHref(blog);
    if (href) {
      blogRoutes.push({
        url: `${baseUrl}${href}`,
        lastModified: blog.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  const examRoutes: MetadataRoute.Sitemap = exams.map((e) => ({
    url: `${baseUrl}/exams/${e.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const sectionRoutes: MetadataRoute.Sitemap = customSections.map((section) => ({
    url: `${baseUrl}${section.href}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  // Deduplicate by URL
  const seen = new Set<string>();
  const combined = [
    ...staticRoutes,
    ...seoDirectoryRoutes,
    ...sectionRoutes,
    ...collegeRoutes,
    ...programmeRoutes,
    ...blogRoutes,
    ...examRoutes,
  ];
  return combined.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
