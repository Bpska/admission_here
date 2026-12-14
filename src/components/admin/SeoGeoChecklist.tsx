"use client";

import {
  CheckCircle2,
  CircleAlert,
  Info,
  ListChecks,
  ExternalLink,
  Wand2,
} from "lucide-react";
import { analyzeBlogContent, topicAppears } from "@/lib/blog-readability";
import { useEffect, useMemo, useState } from "react";
import { runSeoContentAudit, statusColorClass } from "@/lib/blog-seo/seo-audit";
import type {
  ContentStrategyData,
  FeaturedImageMeta,
  InternalLinksData,
  KeywordItem,
  OfficialSourceItem,
  SeoCheckResult,
  SocialMeta,
} from "@/lib/blog-seo/types";

interface Props {
  title: string;
  slug?: string;
  status?: string;
  metaTitle: string;
  metaDescription: string;
  content: string;
  articleSummary?: string;
  keyTakeaways?: string[];
  featuredImageUrl: string;
  featuredImageMeta?: FeaturedImageMeta;
  socialMeta?: SocialMeta;
  hasShortcodes: boolean;
  tags: string[];
  faqCount: number;
  faqs?: { question: string; answer: string }[];
  strategy?: ContentStrategyData;
  keywords?: KeywordItem[];
  sources?: OfficialSourceItem[];
  internalLinks?: InternalLinksData;
  canonicalUrl?: string;
  noIndex?: boolean;
  authorName?: string;
  reviewedByName?: string;
  factCheckedByName?: string;
  nextReviewAt?: string;
  outdatedFlag?: boolean;
  duplicateTitleDetected?: boolean;
  cannibalizationCount?: number;
  activeIssueId?: string | null;
  onGoToField?: (check: SeoCheckResult) => void;
  onActiveIssueResolved?: () => void;
  onQuickFix?: (fixId: string) => void;
}

export function SeoGeoChecklist(props: Props) {
  const [origin, setOrigin] = useState(
    process.env.NEXT_PUBLIC_APP_URL || "https://admissionshub.in",
  );
  const [filter, setFilter] = useState<"ALL" | "ISSUES" | "PASSED">("ALL");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const analysis = useMemo(
    () => analyzeBlogContent(props.content, origin),
    [props.content, origin],
  );

  const report = useMemo(() => {
    return runSeoContentAudit({
      title: props.title,
      slug: props.slug || "",
      status: props.status || "DRAFT",
      metaTitle: props.metaTitle,
      metaDescription: props.metaDescription,
      contentMdx: props.content,
      articleSummary: props.articleSummary || "",
      keyTakeaways: props.keyTakeaways || [],
      featuredImageUrl: props.featuredImageUrl,
      featuredImageMeta: props.featuredImageMeta || {
        fileName: "",
        altText: "",
        title: "",
        caption: "",
        description: "",
        credit: "",
        sourceUrl: "",
        license: "",
        socialImageUrl: "",
        focalPoint: "center",
        cropPreset: "16:9",
      },
      socialMeta: props.socialMeta || { ogTitle: "", ogDescription: "", ogImage: "" },
      tags: props.tags,
      faqs:
        props.faqs ||
        Array.from({ length: props.faqCount }, () => ({ question: "q", answer: "a" })),
      hasCollegeShortcodes: props.hasShortcodes,
      strategy: props.strategy || {
        mainTopic: "",
        primaryFocusKeyword: props.tags[0] || "",
        secondaryFocusKeywords: [],
        supportingKeywordsText: "",
        searchIntents: [],
        primaryIntent: "Informational",
        targetAudiences: ["Undergraduate Students"],
        customAudience: "",
        targetLocations: ["India"],
        customLocation: "",
        academicYear: "",
        isEvergreen: false,
        articleType: "College Admission Guides",
        writingTone: "",
        contentDepth: "",
        preferredLength: "",
        contentLanguage: "English",
      },
      keywords: props.keywords || [],
      sources: props.sources || [],
      internalLinks: props.internalLinks || {
        relatedCourseSlugs: [],
        relatedExamSlugs: [],
        relatedBlogIds: [],
        suggestions: [],
      },
      canonicalUrl: props.canonicalUrl || "",
      noIndex: Boolean(props.noIndex),
      authorName: props.authorName || "Admission Here Editorial",
      reviewedByName: props.reviewedByName || "",
      factCheckedByName: props.factCheckedByName || "",
      nextReviewAt: props.nextReviewAt || "",
      outdatedFlag: Boolean(props.outdatedFlag),
      duplicateTitleDetected: props.duplicateTitleDetected,
      cannibalizationCount: props.cannibalizationCount,
      origin,
    });
  }, [props, origin]);

  const effectiveTitle = props.metaTitle.trim() || props.title.trim();
  const topic =
    props.strategy?.primaryFocusKeyword?.trim() ||
    props.strategy?.mainTopic?.trim() ||
    props.tags[0] ||
    "";

  const visibleChecks = report.checks.filter((c) => {
    if (filter === "ISSUES") return c.status === "FAILED" || c.status === "NEEDS_IMPROVEMENT";
    if (filter === "PASSED") return c.status === "PASSED";
    return true;
  });

  const activeMatch = props.activeIssueId
    ? report.checks.find((c) => c.id === props.activeIssueId)
    : undefined;
  const activeIsFixed = Boolean(activeMatch && activeMatch.status === "PASSED");

  useEffect(() => {
    if (activeIsFixed) {
      props.onActiveIssueResolved?.();
    }
  }, [activeIsFixed, props]);

  function jumpToField(check: SeoCheckResult) {
    if (props.onGoToField) {
      props.onGoToField(check);
      return;
    }
    const el = document.getElementById(`field-${check.fieldTarget}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <section
      id="field-seoAudit"
      aria-label="SEO and Content Quality Analysis"
      className="rounded-xl border bg-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <ListChecks className="h-4 w-4 text-primary" />
          SEO &amp; Content Quality Analysis
        </h2>
        <span
          className={`text-lg font-black ${
            report.totalScore >= 75
              ? "text-emerald-600"
              : report.totalScore >= 50
                ? "text-amber-600"
                : "text-red-600"
          }`}
        >
          {report.totalScore}/100
        </span>
      </div>

      <p className="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 text-[11px] text-blue-950">
        {report.disclaimer}
      </p>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <span className="rounded-lg bg-muted/40 p-2 font-semibold">
          {analysis.wordCount} words
        </span>
        <span className="rounded-lg bg-muted/40 p-2 font-semibold">
          {analysis.readingMinutes} min read
        </span>
      </div>

      {/* Category Rubric Scores */}
      <div className="space-y-1.5 border-t pt-3">
        {report.categoryScores.map((cat) => (
          <div key={cat.category} className="space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{cat.category}</span>
              <span className="font-bold">
                {cat.score}/{cat.maxScore}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.round((cat.score / cat.maxScore) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 text-[11px] border-t pt-3">
        {[
          ["ALL", `All (${report.checks.length})`],
          [
            "ISSUES",
            `Action Needed (${report.checks.filter((c) => c.status === "FAILED" || c.status === "NEEDS_IMPROVEMENT").length})`,
          ],
          ["PASSED", `Passed (${report.checks.filter((c) => c.status === "PASSED").length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k as any)}
            className={`rounded-md border px-2 py-1 font-semibold cursor-pointer ${
              filter === k ? "border-primary bg-primary/10 text-primary" : "bg-background"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
        {visibleChecks.map((check) => {
          const isIssue = check.status === "FAILED" || check.status === "NEEDS_IMPROVEMENT";
          return (
          <li
            key={check.id}
            className="rounded-lg border bg-background p-2.5 space-y-1 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5">
                {check.status === "PASSED" ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                )}
                <span className="font-semibold">{check.label}</span>
              </div>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${statusColorClass(check.status)}`}
              >
                {check.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">{check.explanation}</p>
            {isIssue && (
              <p className="text-[11px] text-foreground/90">{check.recommendation}</p>
            )}
            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => jumpToField(check)}
                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>Go to Field</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </button>
              {check.quickFixId &&
                props.onQuickFix &&
                check.status !== "PASSED" && (
                  <button
                    type="button"
                    onClick={() => props.onQuickFix!(check.quickFixId!)}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Wand2 className="h-2.5 w-2.5" />
                    <span>Quick fill suggestion</span>
                  </button>
                )}
            </div>
          </li>
        );})}
      </ul>

      <div className="space-y-2 border-t pt-3 text-xs">
        <p className="font-semibold">Topic coverage</p>
        {topic ? (
          <>
            <p className="text-muted-foreground">
              Focus topic: <strong className="text-foreground">{topic}</strong>
            </p>
            <p>
              {[
                ["title", effectiveTitle],
                ["introduction", analysis.intro],
                ["description", props.metaDescription],
              ]
                .map(
                  ([label, text]) =>
                    `${label}: ${topicAppears(text, topic) ? "mentioned" : "review"}`,
                )
                .join(" · ")}
            </p>
          </>
        ) : (
          <p className="flex items-start gap-2 text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Set a primary focus keyword or first tag to track topic coverage.
          </p>
        )}
      </div>
    </section>
  );
}
