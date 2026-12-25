"use client";

import { useEffect, useState } from "react";
import { FieldIssueBanner } from "./FieldIssueBanner";
import type { SeoCheckResult } from "@/lib/blog-seo/types";
import {
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ListChecks,
} from "lucide-react";

interface Props {
  title: string;
  contentMdx: string;
  articleSummary: string;
  keyTakeaways: string[];
  onSummaryChange: (value: string) => void;
  onTakeawaysChange: (items: string[]) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

export function SummaryTakeawaysPanel({
  title,
  contentMdx,
  articleSummary,
  keyTakeaways,
  onSummaryChange,
  onTakeawaysChange,
  disabled,
  activeIssue,
  forceOpenSignal,
  onDismissIssue,
}: Props) {
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (forceOpenSignal) setOpen(true);
  }, [forceOpenSignal]);

  async function generateFromArticle(targetIndex?: number) {
    if (busy || !title.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "summary",
          title: title.trim(),
          articleText: contentMdx.replace(/<[^>]*>/g, " ").slice(0, 12000),
        }),
      });
      const data = await res.json();
      if (!res.ok) return;
      if (targetIndex !== undefined) {
        const replacement = data.keyTakeaways?.[targetIndex % (data.keyTakeaways?.length || 1)] || "";
        if (replacement) {
          onTakeawaysChange(
            keyTakeaways.map((item, i) => (i === targetIndex ? replacement : item)),
          );
        }
      } else {
        if (data.articleSummary) onSummaryChange(data.articleSummary);
        if (Array.isArray(data.keyTakeaways)) onTakeawaysChange(data.keyTakeaways);
      }
    } finally {
      setBusy(false);
    }
  }

  function movePoint(index: number, delta: number) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= keyTakeaways.length) return;
    const copy = [...keyTakeaways];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    onTakeawaysChange(copy);
  }

  const isHighlighted = activeIssue?.fieldTarget === "summary";

  return (
    <section id="field-summary" className="rounded-xl border bg-card p-5 space-y-4">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <ListChecks className="h-4 w-4 text-primary" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Article Summary &amp; Key Takeaways
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Optional student-friendly overview displayed near the top of the published post.
            </p>
          </div>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <button
          type="button"
          disabled={disabled || busy || title.trim().length < 3}
          onClick={() => void generateFromArticle()}
          className="rounded-lg border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{busy ? "Generating…" : "Generate from article"}</span>
        </button>
      </div>

      {open && (
        <div className="space-y-4 pt-2 border-t text-xs">
          <div>
            <label className="block font-semibold text-muted-foreground mb-1">
              Article Summary
            </label>
            <textarea
              rows={2}
              disabled={disabled}
              value={articleSummary}
              onChange={(e) => onSummaryChange(e.target.value)}
              placeholder="Concise 1–2 sentence overview of what students will learn (optional; leave empty if not useful for short notices)."
              className={`w-full rounded-lg border bg-background p-2.5 ${
                isHighlighted ? "seo-input-error" : ""
              }`}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-muted-foreground">Key Takeaways</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onTakeawaysChange(["", ...keyTakeaways])}
                className="rounded-md border px-2.5 py-1 text-[11px] font-semibold hover:bg-accent flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add point
              </button>
            </div>

            {keyTakeaways.map((point, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-muted-foreground w-5 text-center">
                  {index + 1}.
                </span>
                <input
                  type="text"
                  disabled={disabled}
                  value={point}
                  onChange={(e) =>
                    onTakeawaysChange(
                      keyTakeaways.map((item, i) => (i === index ? e.target.value : item)),
                    )
                  }
                  placeholder="Clear factual takeaway point..."
                  className="flex-1 rounded-lg border bg-background px-2.5 py-1.5"
                />
                <button
                  type="button"
                  disabled={disabled || index === 0}
                  onClick={() => movePoint(index, -1)}
                  aria-label="Move takeaway up"
                  className="rounded border p-1.5 hover:bg-accent disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={disabled || index === keyTakeaways.length - 1}
                  onClick={() => movePoint(index, 1)}
                  aria-label="Move takeaway down"
                  className="rounded border p-1.5 hover:bg-accent disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={disabled || busy}
                  onClick={() => void generateFromArticle(index)}
                  title="Regenerate this point"
                  className="rounded border p-1.5 hover:bg-accent text-primary cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onTakeawaysChange(keyTakeaways.filter((_, i) => i !== index))
                  }
                  aria-label="Delete takeaway"
                  className="rounded border p-1.5 hover:bg-red-50 text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
