"use client";

import { AlertTriangle } from "lucide-react";
import type { SeoCheckResult } from "@/lib/blog-seo/types";

export function FieldIssueBanner({
  issue,
  onDismiss,
}: {
  issue?: SeoCheckResult | null;
  onDismiss?: () => void;
}) {
  if (!issue) return null;
  return (
    <div
      role="status"
      className="rounded-lg border border-orange-400 bg-orange-50 px-3 py-2 text-xs text-orange-950 flex items-start justify-between gap-2 shadow-2xs"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
        <div className="space-y-0.5">
          <p className="font-bold text-orange-800">
            {issue.label} — Needs Improvement
          </p>
          <p className="text-[11px] text-orange-900">
            {issue.explanation} {issue.recommendation}
          </p>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded border border-orange-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-orange-800 hover:bg-orange-100 cursor-pointer shrink-0"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
