import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://admissionhere.in";

interface MetadataOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  /** @deprecated Kept for call-site compatibility; meta keywords tag is intentionally omitted per SEO best practices. */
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
  type = "website",
  noIndex = false,
  noFollow = false,
}: MetadataOptions): Metadata {
  const url = canonicalUrl || `${BASE_URL}${canonicalPath}`;
  const fullTitle = title.includes("Admission Here") ? title : `${title} | Admission Here`;
  const socialTitle = ogTitle || fullTitle;
  const socialDescription = ogDescription || description;
  const resolvedImage = ogImage.startsWith("http") ? ogImage : `${BASE_URL}${ogImage}`;

  return {
    title: fullTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url,
      siteName: "Admission Here",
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
