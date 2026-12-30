import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { GoogleTagTracker } from "@/components/seo/GoogleTagTracker";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#1a3068",
};

export const metadata: Metadata = {
  title: "Admission Here | Higher Education Discovery & Cutoff Platform",
  description:
    "Admission Here is a private educational information platform helping students explore colleges, courses, tuition fees, cutoffs, and admissions across Odisha, Bihar, Jharkhand, and India.",
};

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-KKLVJP8K";
const GA4_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim() || "";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const enableGoogleTag = process.env.APP_MODE !== "admin";
  const gtagInit = GA4_ID
    ? `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', '${GA4_ID}');`
    : `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());`;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {enableGoogleTag && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: gtagInit,
              }}
            />
          </>
        )}
      </head>
      <body className="antialiased min-h-screen bg-background font-sans text-foreground selection:bg-primary/20 selection:text-primary">
        {enableGoogleTag && (
          <>
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                height="0"
                width="0"
                style={{ display: "none", visibility: "hidden" }}
              />
            </noscript>
            <Suspense fallback={null}>
              <GoogleTagTracker gaMeasurementId={GA4_ID || undefined} />
            </Suspense>
          </>
        )}
        {children}
      </body>
    </html>
  );
}
