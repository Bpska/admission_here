import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://admissionshub.in";

interface MetadataOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  keywords?: string[];
  type?: "website" | "article";
  noIndex?: boolean;
  noFollow?: boolean;
}

export function constructSeoMetadata({
  title,
  description,
  canonicalPath = "",
  canonicalUrl,
  ogTitle,
  ogDescription,
  ogImage = "/logo.png",
  ogImageAlt,
  keywords = [],
  type = "website",
  noIndex = false,
  noFollow = false,
}: MetadataOptions): Metadata {
  const url = canonicalUrl || `${BASE_URL}${canonicalPath}`;
  const socialTitle = ogTitle || `${title} | AdmissionsHub`;
  const socialDescription = ogDescription || description;
  const resolvedImage = ogImage.startsWith("http") ? ogImage : `${BASE_URL}${ogImage}`;

  const defaultKeywords = [
    "Colleges in India",
    "College Admissions 2027",
    "B.Tech Cutoffs",
    "NIRF Rankings",
    "College Predictor",
    "Exam Dates",
    "Placement Statistics",
    ...keywords,
  ];

  return {
    title: `${title} | AdmissionsHub`,
    description,
    keywords: defaultKeywords,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url,
      siteName: "AdmissionsHub Discovery & CMS",
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: ogImageAlt || title,
        },
      ],
      locale: "en_IN",
      type,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: socialDescription,
      images: [resolvedImage],
    },
    robots: {
      index: !noIndex,
      follow: !noFollow,
      googleBot: {
        index: !noIndex,
        follow: !noFollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}
