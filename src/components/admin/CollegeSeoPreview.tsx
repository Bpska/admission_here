"use client";

import { Globe, CheckCircle2, AlertCircle } from "lucide-react";

export function CollegeSeoPreview({
  name,
  slug,
  city,
  state,
  metaTitle,
  metaDescription,
}: {
  name: string;
  slug: string;
  city: string;
  state: string;
  metaTitle: string;
  metaDescription: string;
}) {
  const effectiveTitle = metaTitle.trim() || `${name || "College Name"} Admissions 2027: Courses, Fees & Placements`;
  const effectiveDesc =
    metaDescription.trim() ||
    `Check complete details for ${name || "this college"}, ${city || "City"}, ${state || "State"}. Explore courses, fees, admissions and placements.`;

  const titleOk = effectiveTitle.length >= 30 && effectiveTitle.length <= 65;
  const descOk = effectiveDesc.length >= 100 && effectiveDesc.length <= 165;

  return (
    <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-primary" />
          <span>Google Search &amp; SEO Live Preview</span>
        </span>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className={titleOk ? "text-emerald-700 flex items-center gap-1" : "text-amber-700 flex items-center gap-1"}>
            {titleOk ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            Title: {effectiveTitle.length}/60
          </span>
          <span className={descOk ? "text-emerald-700 flex items-center gap-1" : "text-amber-700 flex items-center gap-1"}>
            {descOk ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            Desc: {effectiveDesc.length}/160
          </span>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-3.5 space-y-1">
        <p className="text-[11px] text-emerald-700 font-mono truncate">
          https://admissionhere.in/college/{slug || "college-slug"}
        </p>
        <p className="text-sm sm:text-base font-semibold text-blue-700 line-clamp-1">
          {effectiveTitle}
        </p>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {effectiveDesc}
        </p>
      </div>
    </div>
  );
}
