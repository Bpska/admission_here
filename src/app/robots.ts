import type { MetadataRoute } from "next";
import { getAppMode, getPublicSiteOrigin } from "@/lib/app-ports";

export default function robots(): MetadataRoute.Robots {
  if (getAppMode() === "admin") {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: ["/"],
        },
      ],
    };
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NEXT_PUBLIC_PUBLIC_URL ? getPublicSiteOrigin() : "https://admissionhere.in")
  ).replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/colleges/", "/college/", "/blog/", "/llms.txt", "/llms-full.txt"],
        disallow: [
          "/login",
          "/register",
          "/student",
          "/admin/",
          "/partner/",
          "/api/v1/admin/",
          "/api/v1/cms/",
          "/api/auth/",
          "/api/v1/leads/",
        ],
      },
      {
        userAgent: [
          "GPTBot",
          "PerplexityBot",
          "ClaudeBot",
          "Applebot-Extended",
          "Google-Extended",
          "CCBot",
        ],
        allow: ["/", "/llms.txt", "/llms-full.txt", "/colleges/", "/college/", "/blog/"],
        disallow: ["/admin/", "/partner/", "/api/", "/login", "/register", "/student"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
