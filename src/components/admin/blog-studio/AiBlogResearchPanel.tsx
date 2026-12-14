"use client";

import { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from "lucide-react";
import type { BlogDraft } from "@/lib/blog-draft";
import type {
  ContentStrategyData,
  KeywordItem,
  OfficialSourceItem,
} from "@/lib/blog-seo/types";
import type { AdvancedGenerationResult } from "@/lib/blog-seo/ai-research-writer";
import { RichBlogRenderer } from "@/components/blog/RichBlogRenderer";

interface Props {
  blogId?: string;
  title: string;
  collegeSlugs: string[];
  strategy: ContentStrategyData;
  keywords: KeywordItem[];
  disabled: boolean;
  hasContent: boolean;
  onBusyChange: (value: boolean) => void;
  onApplyQuick: (draft: BlogDraft) => void;
  onApplyAdvanced: (result: AdvancedGenerationResult, overwriteExisting: boolean) => void;
  onUpdateTitleOptions?: (titles: string[]) => void;
  onAddSources?: (sources: OfficialSourceItem[]) => void;
}

const STAGES = [
  "Analyze topic & search intent",
  "Research English keywords",
  "Ground with database colleges & exams",
  "Plan outline & tables",
  "Draft article, FAQs & metadata",
  "Validate facts & prepare review draft",
];

export function AiBlogResearchPanel({
  blogId,
  title,
  collegeSlugs,
  strategy,
  keywords,
  disabled,
  hasContent,
  onBusyChange,
  onApplyQuick,
  onApplyAdvanced,
}: Props) {
  const [mode, setMode] = useState<"quick" | "advanced">("quick");
  const [expanded, setExpanded] = useState(true);
  const [busy, setBusy] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState("");
  const [quickResult, setQuickResult] = useState<{
    draft: BlogDraft;
    mode: "starter" | "ai";
    message: string;
  } | null>(null);
  const [advResult, setAdvResult] = useState<AdvancedGenerationResult | null>(null);
  const [applied, setApplied] = useState(false);

  // Advanced options
  const [topic, setTopic] = useState("");
  const [officialUrlsText, setOfficialUrlsText] = useState("");
  const [competitorUrlsText, setCompetitorUrlsText] = useState("");
  const [instructions, setInstructions] = useState("");
  const [generateKeywords, setGenerateKeywords] = useState(true);
  const [generateSummary, setGenerateSummary] = useState(true);
  const [generateTables, setGenerateTables] = useState(true);
  const [generateFaqs, setGenerateFaqs] = useState(true);

  const effectiveTopic = topic.trim() || strategy.mainTopic.trim() || title.trim();

  async function runQuick() {
    if (busy || disabled || title.trim().length < 3 || title.trim().length > 180) return;
    setBusy(true);
    onBusyChange(true);
    setError("");
    setQuickResult(null);
    setApplied(false);
    try {
      const response = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "quick", title: title.trim(), collegeSlugs }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to generate a draft.");
      setQuickResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate a draft.");
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  async function runAdvanced() {
    if (busy || disabled || effectiveTopic.length < 3) return;
    setBusy(true);
    onBusyChange(true);
    setError("");
    setAdvResult(null);
    setApplied(false);
    setStageIndex(1);

    const ticker = setInterval(() => {
      setStageIndex((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 1400);

    try {
      const response = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "advanced",
          blogId,
          topic: effectiveTopic,
          strategy,
          selectedKeywords: keywords.filter((k) => k.selected).slice(0, 400),
          officialUrls: officialUrlsText
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean),
          competitorUrls: competitorUrlsText
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 5),
          collegeSlugs,
          additionalInstructions: instructions,
          options: {
            generateKeywords,
            generateSummary,
            generateTakeaways: generateSummary,
            generateTables,
            generateFaqs,
            generateInternalLinks: true,
            generateImageSuggestions: true,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Advanced generation failed.");
      setStageIndex(STAGES.length);
      setAdvResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Advanced generation failed.");
    } finally {
      clearInterval(ticker);
      setBusy(false);
      onBusyChange(false);
    }
  }

  function handleConfirmApplyAdvanced() {
    if (!advResult) return;
    if (
      hasContent &&
      !window.confirm(
        "Replace your existing article body and apply the generated SEO fields, summary, takeaways, keywords, and FAQs?",
      )
    ) {
      return;
    }
    onApplyAdvanced(advResult, true);
    setApplied(true);
  }

  return (
    <section
      id="field-ai-generator"
      className="space-y-4 rounded-xl border bg-card p-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>AI Research &amp; Blog Generator</span>
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Quick draft from title or full multi-stage SEO research &amp; article creation. Never publishes automatically.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("quick")}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                mode === "quick"
                  ? "bg-background text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Mode A: Quick
            </button>
            <button
              type="button"
              onClick={() => setMode("advanced")}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                mode === "advanced"
                  ? "bg-background text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Mode B: Advanced Research
            </button>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            aria-label="Toggle AI generator section"
            className="rounded-lg border p-1.5 text-muted-foreground hover:bg-accent cursor-pointer"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {mode === "quick" ? (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Write from a title: generates article body, SEO meta title, description, tags, category, and FAQs.
              </p>
              <button
                type="button"
                disabled={
                  busy || disabled || title.trim().length < 3 || title.trim().length > 180
                }
                onClick={() => void runQuick()}
                className="w-full rounded-lg bg-primary px-3 py-2 text-xs sm:text-sm font-semibold text-primary-foreground disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{busy ? "Writing your draft…" : "Generate from title"}</span>
              </button>
              {title.trim().length < 3 && (
                <p className="text-xs text-muted-foreground">
                  Type an article title above to begin.
                </p>
              )}
              {title.trim().length > 180 && (
                <p className="text-xs text-amber-700">
                  Shorten the title to 180 characters or fewer to generate a draft.
                </p>
              )}
              {quickResult && (
                <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                  <p role="status" className="text-xs text-muted-foreground">
                    {quickResult.message}
                  </p>
                  <p className="text-xs font-semibold">
                    {quickResult.mode === "ai" ? "AI draft" : "Starter draft"} ·{" "}
                    {quickResult.draft.faqs.length} FAQs · {quickResult.draft.tags.length} tags
                  </p>
                  <details className="rounded-lg border bg-background p-3">
                    <summary className="cursor-pointer text-xs font-semibold">
                      Preview generated draft
                    </summary>
                    <div className="mt-3 max-h-96 space-y-3 overflow-auto text-sm">
                      <h3 className="font-bold">{quickResult.draft.title}</h3>
                      <RichBlogRenderer
                        content={quickResult.draft.contentHtml}
                        blogId="generated-draft-preview"
                      />
                    </div>
                  </details>
                  <button
                    type="button"
                    disabled={disabled || applied}
                    onClick={() => {
                      if (
                        hasContent &&
                        !window.confirm("Replace your existing article text and SEO fields with this draft?")
                      ) {
                        return;
                      }
                      onApplyQuick(quickResult.draft);
                      setApplied(true);
                    }}
                    className="w-full rounded-lg border border-primary bg-background px-3 py-2 text-xs font-bold text-primary hover:bg-primary/5 disabled:opacity-50 cursor-pointer"
                  >
                    {applied
                      ? "Draft added to editor"
                      : hasContent
                        ? "Use draft — replace current text and SEO fields"
                        : "Use draft in editor"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Research Topic (defaults to Article Title / Main Topic)
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={strategy.mainTopic || title || "e.g. Best Engineering Colleges in Odisha 2027"}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Additional Editorial Instructions
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Highlight OJEE counselling steps and tuition fee waiver"
                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Official Source URLs (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={officialUrlsText}
                    onChange={(e) => setOfficialUrlsText(e.target.value)}
                    placeholder="https://ojee.nic.in/..."
                    className="w-full rounded-lg border bg-background p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Competitor Reference URLs (optional, max 5)
                  </label>
                  <textarea
                    rows={2}
                    value={competitorUrlsText}
                    onChange={(e) => setCompetitorUrlsText(e.target.value)}
                    placeholder="https://example.edu/article"
                    className="w-full rounded-lg border bg-background p-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 rounded-lg border bg-muted/20 p-2.5 text-xs">
                <span className="font-semibold flex items-center gap-1 text-muted-foreground">
                  <Sliders className="h-3.5 w-3.5" /> Generate:
                </span>
                {[
                  ["300+ Keywords", generateKeywords, setGenerateKeywords],
                  ["Summary & Takeaways", generateSummary, setGenerateSummary],
                  ["Structured Tables", generateTables, setGenerateTables],
                  ["Student FAQs", generateFaqs, setGenerateFaqs],
                ].map(([label, checked, setter]) => (
                  <label key={String(label)} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(checked)}
                      onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
                    />
                    <span>{String(label)}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                disabled={busy || disabled || effectiveTopic.length < 3}
                onClick={() => void runAdvanced()}
                className="w-full rounded-lg bg-[#1a3068] hover:bg-[#142552] text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Running Stage {stageIndex} of {STAGES.length}…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <span>Run Advanced Research &amp; Generate Draft</span>
                  </>
                )}
              </button>

              {busy && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg border bg-muted/20 p-3 text-[11px]">
                  {STAGES.map((label, idx) => (
                    <div key={label} className="flex items-center gap-1.5">
                      {idx < stageIndex ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      ) : idx === stageIndex ? (
                        <Loader2 className="h-3.5 w-3.5 text-primary animate-spin shrink-0" />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border shrink-0" />
                      )}
                      <span className={idx <= stageIndex ? "font-medium" : "text-muted-foreground"}>
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {advResult && (
                <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      {advResult.mode === "ai" ? "AI Research Draft Ready" : "Database-Grounded Starter Draft Ready"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void runAdvanced()}
                      className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Regenerate
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">{advResult.notice}</p>

                  {advResult.reviewWarnings.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 space-y-1">
                      <p className="font-bold flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> Verification required before publishing:
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {advResult.reviewWarnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <details className="rounded-lg border bg-background p-3">
                    <summary className="cursor-pointer text-xs font-semibold">
                      Review generated draft, title ideas ({advResult.titleOptions.length}), keywords ({advResult.keywords?.length || 0}), summary &amp; FAQs ({advResult.draft.faqs.length})
                    </summary>
                    <div className="mt-3 max-h-80 overflow-y-auto space-y-3 text-xs">
                      <div>
                        <p className="font-bold text-foreground">Summary</p>
                        <p className="text-muted-foreground">{advResult.articleSummary}</p>
                      </div>
                      {advResult.keyTakeaways.length > 0 && (
                        <div>
                          <p className="font-bold text-foreground">Key Takeaways</p>
                          <ul className="list-disc pl-4 text-muted-foreground">
                            {advResult.keyTakeaways.map((k, i) => (
                              <li key={i}>{k}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="border-t pt-2">
                        <RichBlogRenderer
                          content={advResult.draft.contentHtml}
                          blogId="adv-preview"
                        />
                      </div>
                    </div>
                  </details>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleConfirmApplyAdvanced}
                    className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {applied
                      ? "Applied to Editor Fields (Re-apply)"
                      : "Apply All Generated Content & Keywords to Editor"}
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => (mode === "quick" ? void runQuick() : void runAdvanced())}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
