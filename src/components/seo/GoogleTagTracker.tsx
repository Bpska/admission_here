"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function GoogleTagTracker({
  gaMeasurementId,
}: {
  gaMeasurementId?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firstRender = useRef(true);

  useEffect(() => {
    const query = searchParams?.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;

    // Initial page load is already tracked by the inline <head> Google tag snippet.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    if (typeof window === "undefined") return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "page_view",
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    });

    if (gaMeasurementId && typeof window.gtag === "function") {
      window.gtag("config", gaMeasurementId, {
        page_path: pagePath,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [pathname, searchParams, gaMeasurementId]);

  return null;
}
