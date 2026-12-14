"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { analyzeBlogContent } from "@/lib/blog-readability";
import { suggestBlogMetadata } from "@/lib/blog-suggestions";
import { BlogCoverImage } from "@/components/blog/BlogCoverImage";
import { Sparkles, Monitor, Smartphone } from "lucide-react";

import type { SeoCheckResult } from "@/lib/blog-seo/types";

export function BlogSearchAppearance({
  title,
  metaTitle,
  metaDescription,
  primaryFocusKeyword,
  content,
  featuredImageUrl,
  previewPath,
  onTitleChange,
  onDescriptionChange,
  disabled,
  activeIssue,
  onDismissIssue,
}: {
  title: string;
  metaTitle: string;
  metaDescription: string;
  primaryFocusKeyword?: string;
  content: string;
  featuredImageUrl: string;
  previewPath: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  disabled: boolean;
  activeIssue?: SeoCheckResult | null;
  onDismissIssue?: () => void;
}) {
  const id = useId();
  const [origin, setOrigin] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [titleOptions, setTitleOptions] = useState<string[]>([]);
  const [descOptions, setDescOptions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const analysis = useMemo(() => analyzeBlogContent(content), [content]);
  const suggested = useMemo(
    () => suggestBlogMetadata(title, analysis.text),
    [title, analysis.text],
  );
  const previewTitle = metaTitle.trim() || title.trim();
  const previewDescription = metaDescription.trim() || suggested.metaDescription;
  const button =
    "text-xs font-semibold text-primary underline underline-offset-2 disabled:text-muted-foreground disabled:no-underline cursor-pointer";

  async function fetchVariations() {
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "meta",
          title: title.trim(),
          primaryKeyword: primaryFocusKeyword,
          articleText: analysis.text.slice(0, 6000),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTitleOptions(data.metaTitleOptions || []);
        setDescOptions(data.metaDescriptionOptions || []);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="field-metaTitle"
      aria-label="Search appearance"
      className="rounded-xl border bg-card p-5 space-y-4"
    >
      {activeIssue &&
        (activeIssue.fieldTarget === "metaTitle" ||
          activeIssue.fieldTarget === "metaDescription") && (
          <div className="rounded-lg border border-orange-400 bg-orange-50 p-2.5 text-[11px] text-orange-950 flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-orange-800">
                {activeIssue.label}
              </p>
              <p>{activeIssue.recommendation}</p>
            </div>
            {onDismissIssue && (
              <button type="button" onClick={onDismissIssue} className="underline cursor-pointer shrink-0">
                Dismiss
              </button>
            )}
          </div>
        )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-sm">Search appearance</h2>
        <button
          type="button"
          disabled={disabled || busy || !title.trim()}
          onClick={() => void fetchVariations()}
          className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="h-3 w-3" />
          <span>{busy ? "Generating…" : "Suggest variations"}</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap justify-between gap-2 text-xs">
          <label htmlFor={`${id}-title`} className="font-semibold">
            SEO meta title
          </label>
          <span
            className={
              metaTitle.length > 65
                ? "text-amber-700 font-semibold"
                : "text-muted-foreground"
            }
          >
            {metaTitle.length} chars · ~{Math.round(metaTitle.length * 9.2)}px
          </span>
        </div>
        <input
          id={`${id}-title`}
          value={metaTitle}
          onChange={(event) => onTitleChange(event.target.value)}
          disabled={disabled}
          placeholder="A clear, specific title for search"
          className={`w-full rounded-lg border bg-background px-3 py-2 text-xs ${
            activeIssue?.fieldTarget === "metaTitle" ? "seo-input-error" : ""
          }`}
        />
        <button
          type="button"
          disabled={disabled || !title.trim()}
          onClick={() => onTitleChange(suggested.metaTitle)}
          className={button}
        >
          Suggest from title
        </button>
        {titleOptions.length > 0 && (
          <div className="space-y-1 pt-1">
            {titleOptions.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onTitleChange(opt)}
                className="block w-full text-left rounded border bg-muted/30 px-2 py-1 text-[11px] hover:bg-accent cursor-pointer"
              >
                Use: {opt}
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          Aim for roughly 50–60 characters. Leave blank to use the article title.
        </p>
      </div>

      <div id="field-metaDescription" className="space-y-1.5">
        <div className="flex flex-wrap justify-between gap-2 text-xs">
          <label htmlFor={`${id}-description`} className="font-semibold">
            Meta description
          </label>
          <span
            className={
              metaDescription.length > 165
                ? "text-amber-700 font-semibold"
                : "text-muted-foreground"
            }
          >
            {metaDescription.length} characters
          </span>
        </div>
        <textarea
          id={`${id}-description`}
          rows={3}
          value={metaDescription}
          onChange={(event) => onDescriptionChange(event.target.value)}
          disabled={disabled}
          placeholder="Explain what the reader will learn"
          className={`w-full rounded-lg border bg-background p-2.5 text-xs ${
            activeIssue?.fieldTarget === "metaDescription" ? "seo-input-error" : ""
          }`}
        />
        <button
          type="button"
          disabled={disabled || !analysis.text}
          onClick={() => onDescriptionChange(suggested.metaDescription)}
          className={button}
        >
          Suggest from article
        </button>
        {descOptions.length > 0 && (
          <div className="space-y-1 pt-1">
            {descOptions.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onDescriptionChange(opt)}
                className="block w-full text-left rounded border bg-muted/30 px-2 py-1 text-[11px] hover:bg-accent cursor-pointer"
              >
                Use: {opt}
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          Around 120–160 characters is a practical guideline, not a fixed limit.
        </p>
      </div>

      <div className="space-y-2 border-t pt-4" aria-label="Search result preview">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold">Search result preview</p>
          <div className="inline-flex rounded-md border bg-muted/30 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer ${
                previewDevice === "desktop" ? "bg-background font-bold shadow-2xs" : ""
              }`}
            >
              <Monitor className="h-3 w-3" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer ${
                previewDevice === "mobile" ? "bg-background font-bold shadow-2xs" : ""
              }`}
            >
              <Smartphone className="h-3 w-3" /> Mobile
            </button>
          </div>
        </div>
        <div
          className={`overflow-hidden rounded-lg border bg-background p-3 ${
            previewDevice === "mobile" ? "max-w-[320px]" : ""
          }`}
        >
          <p className="break-all text-[11px] text-muted-foreground">
            {origin ? `${origin}${previewPath}` : previewPath}
          </p>
          <p className="mt-1 break-words text-sm sm:text-base leading-snug text-blue-800 dark:text-blue-300">
            {previewTitle || "Your article title"}
          </p>
          <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
            {previewDescription ||
              "Write an introduction or meta description to preview the summary."}
          </p>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Search engines may generate different snippets depending on the user&rsquo;s query.
        </p>
      </div>

      <details className="border-t pt-3">
        <summary className="cursor-pointer text-xs font-semibold">
          Quick card cover preview
        </summary>
        <div className="mt-3 overflow-hidden rounded-lg border">
          <BlogCoverImage
            src={featuredImageUrl || "/logo.png"}
            alt={title || "Article cover preview"}
            variant="article"
          />
          <div className="space-y-1 p-3">
            <p className="break-words text-sm font-bold">
              {previewTitle || "Your article title"}
            </p>
            <p className="break-words text-xs text-muted-foreground">
              {previewDescription || "Your article summary"}
            </p>
          </div>
        </div>
      </details>
    </section>
  );
}
