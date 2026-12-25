"use client";

import Link from "next/link";
import { RichTextEditor } from "./RichTextEditor";
import { createClientId } from "@/lib/client-id";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Radio,
  Save,
  Send,
  Eye,
  Edit3,
  CalendarClock,
  CalendarDays,
  Sparkles,
  History,
  Monitor,
  Tablet,
  Smartphone,
  ArrowUp,
  ArrowDown,
  ListChecks,
  RotateCcw,
} from "lucide-react";
import { toDateTimeLocalValue } from "@/lib/blog-schedule";
import { SeoGeoChecklist } from "./SeoGeoChecklist";
import { BlogSearchAppearance } from "./BlogSearchAppearance";
import { analyzeBlogContent } from "@/lib/blog-readability";
import { suggestBlogMetadata } from "@/lib/blog-suggestions";
import { RichBlogRenderer } from "../blog/RichBlogRenderer";
import { RichBlogEditor } from "./RichBlogEditor";
import { blogCollegeSlugs } from "@/lib/blog-content";
import {
  EMPTY_COMPETITOR_GAP,
  EMPTY_CONTENT_STRATEGY,
  EMPTY_IMAGE_META,
  EMPTY_INTERNAL_LINKS,
  EMPTY_SOCIAL_META,
  type CompetitorGapData,
  type ContentStrategyData,
  type FeaturedImageMeta,
  type InternalLinksData,
  type OfficialSourceItem,
  type SeoCheckResult,
  type SocialMeta,
} from "@/lib/blog-seo/types";
import { FieldIssueBanner } from "./blog-studio/FieldIssueBanner";
import { SelectWithCustom } from "./blog-studio/SelectWithCustom";
import { ContentStrategyPanel } from "./blog-studio/ContentStrategyPanel";
import { ImageSeoPanel } from "./blog-studio/ImageSeoPanel";
import { SummaryTakeawaysPanel } from "./blog-studio/SummaryTakeawaysPanel";
import { InternalLinkingPanel } from "./blog-studio/InternalLinkingPanel";
import { OfficialSourcesPanel } from "./blog-studio/OfficialSourcesPanel";
import { CompetitorClusterPanel } from "./blog-studio/CompetitorClusterPanel";
import {
  AuthorEditorialSidebarPanel,
  ContentFreshnessSidebarPanel,
  SocialSharingSidebarPanel,
  UrlIndexingSidebarPanel,
} from "./blog-studio/SidebarSeoPanels";

export interface BlogEditorInitialData {
  id?: string;
  slug?: string;
  publicPath?: string;
  status?: string;
  editorialStatus?: string;
  publishedAt?: string | Date | null;
  likesEnabled?: boolean;
  commentsEnabled?: boolean;
  faqsJson?: { question: string; answer: string }[];
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  featuredImageUrl?: string;
  tldrSummary?: string[];
  articleSummary?: string | null;
  keyTakeaways?: string[];
  tocEnabled?: boolean;
  contentMdx: string;
  category: string;
  tags?: string[];
  showOnWebsiteBlog?: boolean;
  isLiveBlog?: boolean;
  liveUpdatesJson?: {
    id: string;
    timestamp: string;
    headline: string;
    bodyHtml: string;
    isPinned: boolean;
  }[];
  relatedCollegeSlug?: string;
  canonicalUrl?: string | null;
  noIndex?: boolean;
  noFollow?: boolean;
  featuredImageMetaJson?: FeaturedImageMeta | null;
  socialMetaJson?: SocialMeta | null;
  contentStrategyJson?: ContentStrategyData | null;
  keywordResearchJson?: unknown | null;
  sourcesJson?: OfficialSourceItem[] | null;
  internalLinksJson?: InternalLinksData | null;
  competitorGapJson?: CompetitorGapData | null;
  clusterId?: string | null;
  clusterRole?: string | null;
  reviewFrequency?: string | null;
  nextReviewAt?: string | Date | null;
  assignedReviewer?: string | null;
  updatePriority?: string | null;
  updateNotes?: string | null;
  outdatedFlag?: boolean;
  reviewedByName?: string | null;
  reviewerDesignation?: string | null;
  factCheckedByName?: string | null;
  authorId?: string;
}

interface BlogMdxEditorProps {
  initialDestination?: "website" | "college";
  initialCollegeSlug?: string;
  initialData?: BlogEditorInitialData;
  canPublish?: boolean;
  onSave: (data: any, isPublish: boolean) => Promise<void>;
}

function asDateInput(val?: string | Date | null): string {
  if (!val) return "";
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function BlogMdxEditor({
  initialDestination,
  initialCollegeSlug,
  initialData,
  canPublish = true,
  onSave,
}: BlogMdxEditorProps) {
  const showOnWebsiteBlog =
    initialData?.showOnWebsiteBlog ??
    (initialDestination ? initialDestination === "website" : !initialCollegeSlug);

  const [likesEnabled, setLikesEnabled] = useState(initialData?.likesEnabled ?? true);
  const [commentsEnabled, setCommentsEnabled] = useState(
    initialData?.commentsEnabled ?? true,
  );
  const [title, setTitle] = useState(initialData?.title || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    initialData?.metaDescription || "",
  );
  const [featuredImageUrl, setFeaturedImageUrl] = useState(
    initialData?.featuredImageUrl || "",
  );
  const [category, setCategory] = useState(initialData?.category || "CUTOFF_ANALYSIS");
  const [tagsText, setTagsText] = useState((initialData?.tags || []).join(", "));
  const [tldrBullets] = useState<string[]>(initialData?.tldrSummary || []);
  const [articleSummary, setArticleSummary] = useState(initialData?.articleSummary || "");
  const [keyTakeaways, setKeyTakeaways] = useState<string[]>(
    initialData?.keyTakeaways || [],
  );
  const [tocEnabled, setTocEnabled] = useState(initialData?.tocEnabled ?? true);
  const [contentMdx, setContentMdx] = useState(() => {
    const content = initialData?.contentMdx || "";
    const cSlug = initialData?.relatedCollegeSlug || initialCollegeSlug;
    return cSlug && !blogCollegeSlugs(content).includes(cSlug)
      ? `${content}\n\n<EmbeddedCollegeCTA slug="${cSlug}" />`
      : content;
  });

  // Advanced SEO, Strategy, Sources, Links, Social, Freshness & Author State
  const [strategy, setStrategy] = useState<ContentStrategyData>(() => ({
    ...EMPTY_CONTENT_STRATEGY,
    ...(initialData?.contentStrategyJson || {}),
  }));
  const [featuredImageMeta, setFeaturedImageMeta] = useState<FeaturedImageMeta>(() => ({
    ...EMPTY_IMAGE_META,
    ...(initialData?.featuredImageMetaJson || {}),
  }));
  const [socialMeta, setSocialMeta] = useState<SocialMeta>(() => ({
    ...EMPTY_SOCIAL_META,
    ...(initialData?.socialMetaJson || {}),
  }));
  const [sources, setSources] = useState<OfficialSourceItem[]>(
    Array.isArray(initialData?.sourcesJson) ? initialData!.sourcesJson! : [],
  );
  const [internalLinks, setInternalLinks] = useState<InternalLinksData>(() => ({
    ...EMPTY_INTERNAL_LINKS,
    ...(initialData?.internalLinksJson || {}),
  }));
  const [competitorGap, setCompetitorGap] = useState<CompetitorGapData>(() => ({
    ...EMPTY_COMPETITOR_GAP,
    ...(initialData?.competitorGapJson || {}),
  }));
  const [clusterId, setClusterId] = useState<string | null>(
    initialData?.clusterId || null,
  );
  const [clusterRole, setClusterRole] = useState<string>(
    initialData?.clusterRole || "SUPPORTING",
  );
  const [canonicalUrl, setCanonicalUrl] = useState(initialData?.canonicalUrl || "");
  const [noIndex, setNoIndex] = useState(Boolean(initialData?.noIndex));
  const [noFollow, setNoFollow] = useState(Boolean(initialData?.noFollow));
  const [editorialStatus, setEditorialStatus] = useState(
    initialData?.editorialStatus || initialData?.status || "DRAFT",
  );
  const [reviewedByName, setReviewedByName] = useState(
    initialData?.reviewedByName || "",
  );
  const [reviewerDesignation, setReviewerDesignation] = useState(
    initialData?.reviewerDesignation || "",
  );
  const [factCheckedByName, setFactCheckedByName] = useState(
    initialData?.factCheckedByName || "",
  );
  const [reviewFrequency, setReviewFrequency] = useState(
    initialData?.reviewFrequency || "MONTHLY",
  );
  const [nextReviewAt, setNextReviewAt] = useState(() =>
    asDateInput(initialData?.nextReviewAt),
  );
  const [assignedReviewer, setAssignedReviewer] = useState(
    initialData?.assignedReviewer || "",
  );
  const [updatePriority, setUpdatePriority] = useState(
    initialData?.updatePriority || "NORMAL",
  );
  const [updateNotes, setUpdateNotes] = useState(initialData?.updateNotes || "");
  const [outdatedFlag, setOutdatedFlag] = useState(Boolean(initialData?.outdatedFlag));

  const [featuredBusy, setFeaturedBusy] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [isLiveBlog, setIsLiveBlog] = useState(initialData?.isLiveBlog || false);
  const [liveUpdates, setLiveUpdates] = useState(initialData?.liveUpdatesJson || []);
  const [faqs, setFaqs] = useState(initialData?.faqsJson || []);
  const [saveError, setSaveError] = useState("");
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">(
    "desktop",
  );
  const [saving, setSaving] = useState(false);
  const generating = false;
  const [titleIdeas, setTitleIdeas] = useState<string[]>([]);
  const [titleBusy, setTitleBusy] = useState(false);
  const [faqBusy, setFaqBusy] = useState(false);
  const [duplicateTitleDetected, setDuplicateTitleDetected] = useState(false);
  const [cannibalizationCount, setCannibalizationCount] = useState(0);
  const [activeIssue, setActiveIssue] = useState<SeoCheckResult | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const [forceOpenCounts, setForceOpenCounts] = useState<Record<string, number>>({});

  function handleGoToField(check: SeoCheckResult) {
    setActiveIssue(check);
    setFocusSignal((s) => s + 1);
    setForceOpenCounts((prev) => ({
      ...prev,
      [check.fieldTarget]: (prev[check.fieldTarget] || 0) + 1,
    }));
    if (check.fieldTarget === "editor") {
      setActiveTab("write");
    }
    setTimeout(() => {
      const container = document.getElementById(`field-${check.fieldTarget}`);
      if (!container) return;
      container.scrollIntoView({ behavior: "smooth", block: "center" });
      if (check.fieldTarget !== "editor") {
        const focusTarget = container.querySelector<HTMLElement>(
          "input:not([type='checkbox']):not([type='radio']), textarea, select",
        );
        focusTarget?.focus({ preventScroll: true });
      }
    }, 90);
  }

  // Revisions & Local Auto-Draft Recovery
  const [showRevisions, setShowRevisions] = useState(false);
  const [revisions, setRevisions] = useState<
    { id: string; title: string; editorName?: string; note?: string; createdAt: string }[]
  >([]);
  const [draftBackup, setDraftBackup] = useState<{
    savedAt: string;
    title: string;
    contentMdx: string;
    metaTitle: string;
    metaDescription: string;
  } | null>(null);

  const [scheduleMode, setScheduleMode] = useState<"now" | "schedule">(
    initialData?.status === "SCHEDULED" && initialData?.publishedAt
      ? "schedule"
      : "now",
  );
  const [scheduledAt, setScheduledAt] = useState<string>(() =>
    initialData?.status === "SCHEDULED" && initialData?.publishedAt
      ? toDateTimeLocalValue(initialData.publishedAt)
      : "",
  );

  const storageKey = `admissionhere_blog_draft_${initialData?.id || "new"}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (
        parsed &&
        parsed.contentMdx &&
        parsed.contentMdx !== (initialData?.contentMdx || "")
      ) {
        setDraftBackup(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey, initialData?.contentMdx]);

  const setPresetSchedule = (daysAhead: number, hour: number, minute = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    setScheduleMode("schedule");
    setScheduledAt(toDateTimeLocalValue(d));
  };

  const snapshot = JSON.stringify({
    likesEnabled,
    commentsEnabled,
    title,
    slug,
    metaTitle,
    metaDescription,
    featuredImageUrl,
    category,
    tagsText,
    articleSummary,
    keyTakeaways,
    tocEnabled,
    contentMdx,
    showOnWebsiteBlog,
    isLiveBlog,
    liveUpdates,
    faqs,
    scheduleMode,
    scheduledAt,
    strategy,
    featuredImageMeta,
    socialMeta,
    sources,
    internalLinks,
    competitorGap,
    clusterId,
    clusterRole,
    canonicalUrl,
    noIndex,
    noFollow,
    editorialStatus,
    reviewedByName,
    reviewerDesignation,
    factCheckedByName,
    reviewFrequency,
    nextReviewAt,
    assignedReviewer,
    updatePriority,
    updateNotes,
    outdatedFlag,
  });
  const initialSnapshot = useRef(snapshot);
  const dirty = initialSnapshot.current !== snapshot;

  // Auto-save working draft locally every 6 seconds when dirty
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            savedAt: new Date().toISOString(),
            title,
            contentMdx,
            metaTitle,
            metaDescription,
          }),
        );
      } catch {
        // Ignore quota errors
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [dirty, storageKey, title, contentMdx, metaTitle, metaDescription]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const reading = useMemo(() => analyzeBlogContent(contentMdx), [contentMdx]);
  const wordCount = reading.wordCount;
  const tags = tagsText
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const autoSlugFromTitle = () =>
    (title || "article")
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 80)
      .replace(/^-+|-+$/g, "");

  const effectiveSlug = slug.trim() || autoSlugFromTitle() || "article";
  const previewCollege =
    initialData?.relatedCollegeSlug || blogCollegeSlugs(contentMdx).sort()[0] || "college";
  const previewPath =
    showOnWebsiteBlog
      ? `/blog/${effectiveSlug}`
      : `/college/${previewCollege}/blogs/${effectiveSlug}`;

  const insertShortcode = (shortcode: string) => {
    setContentMdx((prev) => `${prev}\n\n${shortcode}\n\n`);
  };

  async function generateTitleIdeas() {
    if (titleBusy || (!title.trim() && !strategy.mainTopic.trim())) return;
    setTitleBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "titles",
          topic: strategy.mainTopic.trim() || title.trim(),
          location: strategy.targetLocations[0] || "",
          academicYear: strategy.isEvergreen ? "" : strategy.academicYear,
          articleType: strategy.articleType,
        }),
      });
      const data = await res.json();
      if (res.ok) setTitleIdeas(data.titleOptions || []);
    } finally {
      setTitleBusy(false);
    }
  }

  async function generateFaqsFromKeywords() {
    if (faqBusy || !title.trim()) return;
    setFaqBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "faqs",
          title: title.trim(),
          questionKeywords: [],
          articleText: reading.text.slice(0, 8000),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.faqs)) {
        const existingNorm = new Set(
          faqs.map((f) => f.question.trim().toLowerCase()),
        );
        const fresh = data.faqs.filter(
          (f: { question: string }) =>
            !existingNorm.has(f.question.trim().toLowerCase()),
        );
        setFaqs([...fresh, ...faqs]);
      }
    } finally {
      setFaqBusy(false);
    }
  }

  async function loadRevisions() {
    if (!initialData?.id) return;
    setShowRevisions((prev) => !prev);
    const res = await fetch(`/api/v1/cms/blogs/${initialData.id}/revisions`);
    if (res.ok) {
      const data = await res.json();
      setRevisions(data.revisions || []);
    }
  }

  async function restoreRevision(revisionId: string) {
    if (!initialData?.id) return;
    if (!window.confirm("Restore this revision into the editor? You can review before saving.")) {
      return;
    }
    const res = await fetch(`/api/v1/cms/blogs/${initialData.id}/revisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revisionId }),
    });
    const data = await res.json();
    if (res.ok && data.revision) {
      setTitle(data.revision.title);
      setContentMdx(data.revision.contentMdx);
      setMetaTitle(data.revision.metaTitle || "");
      setMetaDescription(data.revision.metaDescription || "");
      setShowRevisions(false);
    }
  }

  function handleQuickFix(fixId: string) {
    const suggested = suggestBlogMetadata(title, reading.text);
    if (fixId === "suggest-meta-title" && title.trim()) {
      setMetaTitle(suggested.metaTitle);
    } else if (fixId === "suggest-meta-desc" && reading.text) {
      setMetaDescription(suggested.metaDescription);
    } else if (fixId === "generate-faqs") {
      void generateFaqsFromKeywords();
    } else if (fixId === "generate-summary") {
      const el = document.getElementById("field-summary");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function moveFaq(index: number, delta: number) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= faqs.length) return;
    const copy = [...faqs];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setFaqs(copy);
  }

  const handleFormSubmit = async (publish: boolean, useSchedule = false) => {
    if (saving || mediaBusy || featuredBusy || generating) return;
    setSaving(true);
    setSaveError("");
    try {
      if (title.trim().length < 3) {
        throw new Error("Enter an article title with at least 3 characters.");
      }
      if (contentMdx.replace(/<[^>]*>/g, " ").trim().length < 10) {
        throw new Error("Write at least 10 characters of article content.");
      }
      if (faqs.some((faq) => !faq.question.trim() || !faq.answer.trim())) {
        throw new Error(
          "Complete both the question and answer for each FAQ, or remove the empty FAQ.",
        );
      }

      const tagsArray = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      let scheduledIso: string | null = null;
      if (useSchedule) {
        if (!scheduledAt) {
          throw new Error("Select a schedule date and time before scheduling.");
        }
        const parsed = new Date(scheduledAt);
        if (Number.isNaN(parsed.getTime())) {
          throw new Error("Enter a valid schedule date and time.");
        }
        if (parsed.getTime() <= Date.now()) {
          throw new Error(
            "Schedule date and time must be in the future, or switch to Publish immediately.",
          );
        }
        scheduledIso = parsed.toISOString();
      }

      if (
        !showOnWebsiteBlog &&
        (publish || useSchedule) &&
        blogCollegeSlugs(contentMdx).length === 0
      ) {
        throw new Error(
          "Select at least one college in Colleges linked to this article before publishing or scheduling.",
        );
      }

      await onSave(
        {
          id: initialData?.id,
          slug: slug.trim() || undefined,
          title: title.trim(),
          metaTitle,
          metaDescription,
          featuredImageUrl: featuredImageUrl.trim(),
          faqsJson: faqs.map((faq) => ({
            question: faq.question.trim(),
            answer: faq.answer.trim(),
          })),
          category,
          tags: tagsArray,
          tldrSummary: tldrBullets,
          articleSummary: articleSummary.trim() || null,
          keyTakeaways: keyTakeaways.map((k) => k.trim()).filter(Boolean),
          tocEnabled,
          contentMdx,
          relatedCollegeId: null,
          showOnWebsiteBlog,
          likesEnabled,
          commentsEnabled,
          isLiveBlog,
          liveUpdatesJson: liveUpdates,
          scheduledAt: scheduledIso,
          canonicalUrl: canonicalUrl.trim() || null,
          noIndex,
          noFollow,
          editorialStatus,
          featuredImageMetaJson: featuredImageMeta,
          socialMetaJson: socialMeta,
          contentStrategyJson: strategy,
          sourcesJson: sources,
          internalLinksJson: internalLinks,
          competitorGapJson: competitorGap,
          clusterId,
          clusterRole,
          contentType: strategy.articleType,
          reviewFrequency,
          nextReviewAt: nextReviewAt ? new Date(`${nextReviewAt}T09:00:00Z`).toISOString() : null,
          assignedReviewer: assignedReviewer.trim() || null,
          updatePriority,
          updateNotes: updateNotes.trim() || null,
          outdatedFlag,
          reviewedByName: reviewedByName.trim() || null,
          reviewerDesignation: reviewerDesignation.trim() || null,
          factCheckedByName: factCheckedByName.trim() || null,
        },
        publish && !useSchedule,
      );
      initialSnapshot.current = snapshot;
      try {
        localStorage.removeItem(storageKey);
        setDraftBackup(null);
      } catch {
        // Ignore storage errors
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Unable to save article.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid min-w-0 grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
      {/* Main Content Area (2 columns) */}
      <div className="min-w-0 xl:col-span-2 space-y-5">
        {saveError && (
          <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {saveError}
          </p>
        )}

        {draftBackup && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              Recovered an unsaved local draft from{" "}
              <strong>{new Date(draftBackup.savedAt).toLocaleString("en-IN")}</strong>.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTitle(draftBackup.title);
                  setContentMdx(draftBackup.contentMdx);
                  setMetaTitle(draftBackup.metaTitle);
                  setMetaDescription(draftBackup.metaDescription);
                  setDraftBackup(null);
                }}
                className="rounded-md bg-amber-800 px-2.5 py-1 text-white font-semibold cursor-pointer"
              >
                Restore Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem(storageKey);
                  setDraftBackup(null);
                }}
                className="underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {isLiveBlog && (
          <section className="bg-card border rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Live updates</h2>
              <button
                type="button"
                className="border px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-accent cursor-pointer"
                onClick={() =>
                  setLiveUpdates((items) => [
                    {
                      id: createClientId(),
                      timestamp: new Date().toISOString(),
                      headline: "",
                      bodyHtml: "",
                      isPinned: false,
                    },
                    ...items,
                  ])
                }
              >
                Add live update
              </button>
            </div>
            {liveUpdates.map((update, index) => (
              <fieldset key={update.id} className="border rounded-lg p-3 space-y-2">
                <label className="block text-xs">
                  Headline
                  <input
                    aria-label={`Update ${index + 1} headline`}
                    className="block w-full p-2 border rounded"
                    value={update.headline}
                    onChange={(event) =>
                      setLiveUpdates((items) =>
                        items.map((item) =>
                          item.id === update.id
                            ? { ...item, headline: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="block text-xs">
                  Date and time
                  <input
                    type="datetime-local"
                    className="block w-full p-2 border rounded"
                    value={new Date(
                      new Date(update.timestamp).getTime() -
                        new Date(update.timestamp).getTimezoneOffset() * 60000,
                    )
                      .toISOString()
                      .slice(0, 16)}
                    onChange={(event) => {
                      if (event.target.value)
                        setLiveUpdates((items) =>
                          items.map((item) =>
                            item.id === update.id
                              ? { ...item, timestamp: new Date(event.target.value).toISOString() }
                              : item,
                          ),
                        );
                    }}
                  />
                </label>
                <RichTextEditor
                  label="Live update text"
                  value={update.bodyHtml}
                  onChange={(value) =>
                    setLiveUpdates((items) =>
                      items.map((item) =>
                        item.id === update.id ? { ...item, bodyHtml: value } : item,
                      ),
                    )
                  }
                  disabled={saving}
                />
                <label className="text-xs flex gap-2">
                  <input
                    type="checkbox"
                    checked={update.isPinned}
                    onChange={(event) =>
                      setLiveUpdates((items) =>
                        items.map((item) =>
                          item.id === update.id
                            ? { ...item, isPinned: event.target.checked }
                            : item,
                        ),
                      )
                    }
                  />
                  Pin this update
                </label>
                <button
                  type="button"
                  className="text-xs text-red-700 underline cursor-pointer"
                  onClick={() =>
                    setLiveUpdates((items) =>
                      items.filter((item) => item.id !== update.id),
                    )
                  }
                >
                  Remove update
                </button>
              </fieldset>
            ))}
          </section>
        )}

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground">
          <span>
            <strong className="text-foreground">{initialData?.status || "DRAFT"}</strong> ({editorialStatus}) ·{" "}
            {dirty ? "Unsaved changes (auto-backed up locally)" : "Saved"}
          </span>
          <div className="flex items-center gap-3">
            <span>
              {wordCount} words · {Math.max(1, Math.ceil(wordCount / 200))} min read
            </span>
            {initialData?.id && (
              <button
                type="button"
                onClick={() => void loadRevisions()}
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                <span>Revisions</span>
              </button>
            )}
          </div>
        </div>

        {showRevisions && initialData?.id && (
          <div className="rounded-xl border bg-card p-4 space-y-2 text-xs">
            <h3 className="font-bold flex items-center gap-1.5">
              <History className="h-4 w-4 text-primary" /> Saved Article Revisions
            </h3>
            {revisions.length ? (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 bg-background"
                  >
                    <div>
                      <p className="font-semibold">{rev.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(rev.createdAt).toLocaleString("en-IN")} · {rev.editorName || "Editor"} ({rev.note || "Saved"})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void restoreRevision(rev.id)}
                      className="rounded border px-2.5 py-1 font-semibold text-primary hover:bg-primary/5 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No saved revisions found yet.</p>
            )}
          </div>
        )}

        {/* 1. Article Title & Optimizer */}
        <section id="field-title" className="bg-card border rounded-xl p-5 space-y-4">
          {activeIssue?.fieldTarget === "title" && (
            <FieldIssueBanner issue={activeIssue} onDismiss={() => setActiveIssue(null)} />
          )}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-bold text-foreground uppercase tracking-wider">
                Article title * <span className="font-normal normal-case text-muted-foreground">(becomes public H1)</span>
              </label>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="text-muted-foreground">{title.length} chars</span>
                <button
                  type="button"
                  disabled={titleBusy || (!title.trim() && !strategy.mainTopic.trim())}
                  onClick={() => void generateTitleIdeas()}
                  className="font-semibold text-primary hover:underline flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{titleBusy ? "Thinking…" : "Generate Title Ideas (5–10)"}</span>
                </button>
              </div>
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Best Engineering Colleges in Odisha 2027: Fees, Admission, Courses and Placements"
              className={`w-full text-base sm:text-lg font-bold border rounded-lg px-3.5 py-2.5 bg-background outline-hidden focus:border-primary ${
                activeIssue?.fieldTarget === "title" ? "seo-input-error" : ""
              }`}
            />
          </div>

          {titleIdeas.length > 0 && (
            <div className="rounded-lg border bg-muted/20 p-3 space-y-1.5 text-xs">
              <p className="font-semibold">Suggested Student-Focused Headlines (click to apply):</p>
              {titleIdeas.map((idea, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTitle(idea)}
                  className="block w-full text-left rounded border bg-background px-2.5 py-1.5 hover:border-primary hover:bg-primary/5 cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 2. Content Strategy & Search Intent */}
        <ContentStrategyPanel
          strategy={strategy}
          onChange={setStrategy}
          disabled={saving || generating}
          activeIssue={activeIssue}
          forceOpenSignal={forceOpenCounts.strategy || 0}
          onDismissIssue={() => setActiveIssue(null)}
        />

        {/* 3. Category, Live Updates, Tags & Featured Image SEO */}
        <section className="bg-card border rounded-xl p-5 space-y-4">
          <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Category
              </label>
              <SelectWithCustom
                ariaLabel="Category"
                disabled={saving || generating}
                value={category}
                options={[
                  { value: "EXAM_NEWS", label: "Exam News & Live Updates" },
                  { value: "ADMISSION_ALERT", label: "Admission Alert" },
                  { value: "CUTOFF_ANALYSIS", label: "Cutoff Analysis" },
                  { value: "COLLEGE_ROUNDUP", label: "College Roundup" },
                  { value: "CAREER_GUIDE", label: "Career Guide" },
                  { value: "SCHOLARSHIP", label: "Scholarships" },
                ]}
                onChange={(val) => setCategory(val)}
                customValue={strategy.customCategory || ""}
                onCustomChange={(nextCustom) =>
                  setStrategy((prev) => ({ ...prev, customCategory: nextCustom }))
                }
                className="w-full text-xs border rounded-lg px-3 py-2 bg-background"
                customPlaceholder="Write custom category (e.g. Odisha Counselling)..."
                maxLength={80}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:pt-6">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isLiveBlog}
                  onChange={(e) => setIsLiveBlog(e.target.checked)}
                  className="rounded text-primary"
                />
                <span className="flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5 text-red-500" />
                  Enable live updates
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={tocEnabled}
                  onChange={(e) => setTocEnabled(e.target.checked)}
                  className="rounded text-primary"
                />
                <span className="flex items-center gap-1">
                  <ListChecks className="w-3.5 h-3.5 text-primary" />
                  Show Table of Contents
                </span>
              </label>
            </div>
          </div>

          <ImageSeoPanel
            featuredImageUrl={featuredImageUrl}
            imageMeta={featuredImageMeta}
            onImageUrlChange={setFeaturedImageUrl}
            onImageMetaChange={setFeaturedImageMeta}
            onBusyChange={setFeaturedBusy}
            disabled={saving}
            activeIssue={activeIssue}
            forceOpenSignal={forceOpenCounts.image || 0}
            onDismissIssue={() => setActiveIssue(null)}
          />

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Public Blog Tags <span className="font-normal">(concise topics, 3–8 recommended; first tag = fallback main topic)</span>
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="jee-main, cutoff-2027, nit-rourkela"
              className="w-full text-xs border rounded-lg px-3 py-2 bg-background outline-hidden focus:border-primary"
            />
          </div>
        </section>

        {/* 6. Article Summary & Key Takeaways */}
        <SummaryTakeawaysPanel
          title={title}
          contentMdx={contentMdx}
          articleSummary={articleSummary}
          keyTakeaways={keyTakeaways}
          onSummaryChange={setArticleSummary}
          onTakeawaysChange={setKeyTakeaways}
          disabled={saving || generating}
          activeIssue={activeIssue}
          forceOpenSignal={forceOpenCounts.summary || 0}
          onDismissIssue={() => setActiveIssue(null)}
        />

        {/* 7. Linked Colleges & Smart Internal Linking */}
        <InternalLinkingPanel
          blogId={initialData?.id}
          title={title}
          primaryFocusKeyword={strategy.primaryFocusKeyword}
          contentMdx={contentMdx}
          onContentChange={setContentMdx}
          internalLinks={internalLinks}
          onInternalLinksChange={setInternalLinks}
          onOverlapAlert={(dup, count) => {
            setDuplicateTitleDetected(dup);
            setCannibalizationCount(count);
          }}
          disabled={saving || generating}
          activeIssue={activeIssue}
          forceOpenSignal={forceOpenCounts.links || 0}
          onDismissIssue={() => setActiveIssue(null)}
        />

        {/* 8. Visual Content Editor & Responsive Preview */}
        <div id="field-editor" className="bg-card border rounded-xl overflow-hidden">
          <div className="p-3 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={mediaBusy}
                onClick={() => setActiveTab("write")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "write"
                    ? "bg-background border shadow-2xs text-primary"
                    : "text-muted-foreground"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Visual editor</span>
              </button>
              <button
                type="button"
                disabled={mediaBusy}
                onClick={() => setActiveTab("preview")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-background border shadow-2xs text-primary"
                    : "text-muted-foreground"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </button>
            </div>

            {activeTab === "preview" ? (
              <div className="flex items-center gap-1 text-[11px]">
                {[
                  ["desktop", Monitor, "Desktop"],
                  ["tablet", Tablet, "Tablet"],
                  ["mobile", Smartphone, "Mobile"],
                ].map(([key, Icon, label]) => {
                  const IconComp = Icon as typeof Monitor;
                  return (
                    <button
                      key={String(key)}
                      type="button"
                      onClick={() => setPreviewDevice(key as any)}
                      className={`px-2 py-1 rounded border flex items-center gap-1 cursor-pointer ${
                        previewDevice === key
                          ? "bg-background font-bold text-primary"
                          : "text-muted-foreground"
                      }`}
                    >
                      <IconComp className="h-3 w-3" />
                      <span>{String(label)}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-muted-foreground text-[11px] mr-1 hidden sm:inline">
                  Insert Block:
                </span>
                <button
                  type="button"
                  onClick={() => insertShortcode("<LiveBlogTicker />")}
                  className="px-2 py-1 rounded border bg-background hover:bg-accent text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Radio className="w-3 h-3 text-red-600" />
                  <span>+ Live Feed</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === "write" ? (
            <RichBlogEditor
              value={contentMdx}
              onChange={setContentMdx}
              onBusyChange={setMediaBusy}
              highlightedIssue={activeIssue?.fieldTarget === "editor" ? activeIssue : null}
              focusSignal={focusSignal}
              onDismissIssue={() => setActiveIssue(null)}
            />
          ) : (
            <div className="p-4 sm:p-6 bg-muted/20 max-h-[600px] overflow-y-auto">
              <div
                className={`mx-auto bg-background rounded-xl border p-5 ${
                  previewDevice === "mobile"
                    ? "max-w-[375px]"
                    : previewDevice === "tablet"
                      ? "max-w-[720px]"
                      : "max-w-4xl"
                }`}
              >
                {articleSummary.trim() && (
                  <div className="mb-4 rounded-xl border bg-primary/5 p-4 text-xs space-y-2">
                    <p className="font-bold text-primary uppercase">Article Summary</p>
                    <p>{articleSummary}</p>
                    {keyTakeaways.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {keyTakeaways.map((k, i) => (
                          <li key={i}>{k}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <RichBlogRenderer
                  content={contentMdx}
                  tldrSummary={tldrBullets}
                  isLiveBlog={isLiveBlog}
                  liveUpdates={liveUpdates}
                  blogId={initialData?.id || "preview-id"}
                />
              </div>
            </div>
          )}
        </div>

        {/* 9. Frequently Asked Questions */}
        <section id="field-faqs" className="space-y-4 rounded-xl border bg-card p-5">
          {activeIssue?.fieldTarget === "faqs" && (
            <FieldIssueBanner issue={activeIssue} onDismiss={() => setActiveIssue(null)} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-sm">Frequently asked questions</h2>
              <p className="text-xs text-muted-foreground">
                Add direct student Q&amp;As (avoid repeating identical questions; only valid visible FAQs render in structured data).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving || faqBusy || !title.trim()}
                onClick={() => void generateFaqsFromKeywords()}
                className="rounded-lg border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{faqBusy ? "Generating…" : "AI Generate FAQs"}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                onClick={() =>
                  setFaqs((items) => [{ question: "", answer: "" }, ...items])
                }
              >
                Add question
              </button>
            </div>
          </div>

          {faqs.map((faq, index) => (
            <fieldset key={index} className="space-y-2 rounded-lg border p-3">
              <legend className="px-1 text-xs font-semibold flex items-center gap-2">
                <span>Question {index + 1}</span>
              </legend>
              <label className="block text-xs">
                Question
                <input
                  value={faq.question}
                  disabled={saving}
                  onChange={(event) =>
                    setFaqs((items) =>
                      items.map((item, i) =>
                        i === index ? { ...item, question: event.target.value } : item,
                      ),
                    )
                  }
                  className="mt-1 w-full rounded border bg-background p-2 text-sm"
                />
              </label>
              <label className="block text-xs">
                Answer
                <textarea
                  value={faq.answer}
                  disabled={saving}
                  onChange={(event) =>
                    setFaqs((items) =>
                      items.map((item, i) =>
                        i === index ? { ...item, answer: event.target.value } : item,
                      ),
                    )
                  }
                  rows={3}
                  className="mt-1 w-full rounded border bg-background p-2 text-sm"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={saving || index === 0}
                    onClick={() => moveFaq(index, -1)}
                    className="rounded border p-1 text-xs disabled:opacity-30 cursor-pointer"
                    aria-label="Move FAQ up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || index === faqs.length - 1}
                    onClick={() => moveFaq(index, 1)}
                    className="rounded border p-1 text-xs disabled:opacity-30 cursor-pointer"
                    aria-label="Move FAQ down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFaqs((items) => items.filter((_, i) => i !== index))}
                  className="text-xs text-red-600 underline cursor-pointer"
                >
                  Remove question
                </button>
              </div>
            </fieldset>
          ))}
        </section>

        {/* 10. Official Sources & Fact Verification */}
        <OfficialSourcesPanel
          sources={sources}
          onChange={setSources}
          onInsertCitation={(snippet) => setContentMdx((prev) => `${prev}\n${snippet}`)}
          defaultVerifierName={reviewedByName || factCheckedByName || "Editorial Team"}
          disabled={saving}
          activeIssue={activeIssue}
          forceOpenSignal={forceOpenCounts.sources || 0}
          onDismissIssue={() => setActiveIssue(null)}
        />

        {/* 11. Competitor Gap & Topic Clusters */}
        <CompetitorClusterPanel
          topic={strategy.mainTopic || title}
          clusterId={clusterId}
          clusterRole={clusterRole}
          competitorGap={competitorGap}
          onClusterChange={(id, role) => {
            setClusterId(id);
            setClusterRole(role);
          }}
          onCompetitorGapChange={setCompetitorGap}
          disabled={saving}
        />

        {/* Sticky Action Bar */}
        <div className="admin-form-actions admin-sticky-actions sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3.5 shadow-lg">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab((t) => (t === "write" ? "preview" : "write"));
                document.getElementById("field-editor")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-3 py-2 rounded-lg border text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              {activeTab === "write" ? "Preview Article" : "Back to Editor"}
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById("field-seoAudit")?.scrollIntoView({ behavior: "smooth" })
              }
              className="px-3 py-2 rounded-lg border text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              SEO Checks
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving || mediaBusy || featuredBusy || generating}
              onClick={() => {
                if (
                  initialData?.status !== "PUBLISHED" ||
                  window.confirm(
                    "Move this article to drafts? It will no longer be publicly visible.",
                  )
                ) {
                  void handleFormSubmit(false);
                }
              }}
              className="px-4 py-2 rounded-lg border bg-background hover:bg-accent text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? "Saving…"
                  : initialData?.status === "PUBLISHED"
                    ? "Move to draft"
                    : "Save draft"}
              </span>
            </button>

            {canPublish ? (
              scheduleMode === "schedule" ? (
                <button
                  type="button"
                  disabled={saving || mediaBusy || featuredBusy || generating}
                  onClick={() => void handleFormSubmit(false, true)}
                  className="px-5 py-2 rounded-lg bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-purple-800 transition-colors shadow-xs cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? "Scheduling…"
                      : initialData?.status === "SCHEDULED"
                        ? "Update schedule"
                        : "Schedule article"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving || mediaBusy || featuredBusy || generating}
                  onClick={() => void handleFormSubmit(true, false)}
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? "Saving…"
                      : initialData?.status === "PUBLISHED"
                        ? "Update published article"
                        : "Publish article"}
                  </span>
                </button>
              )
            ) : (
              <span className="text-[11px] text-amber-600 font-semibold px-3 py-2 rounded-lg border bg-amber-50">
                Publishing requires admin approval
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar: Publishing, Metadata, Indexing, Social, SEO Analysis, Freshness, Editorial */}
      <div className="min-w-0 space-y-5">
        {canPublish && (
          <section className="space-y-3 rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-sm flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-purple-700" />
                <span>Publish schedule</span>
              </h2>
              <Link
                href="/admin/blogs/calendar"
                className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Full calendar
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setScheduleMode("now")}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  scheduleMode === "now"
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-background text-muted-foreground hover:bg-accent"
                }`}
              >
                Publish now
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setScheduleMode("schedule");
                  if (!scheduledAt) setPresetSchedule(1, 9, 0);
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  scheduleMode === "schedule"
                    ? "border-purple-600 bg-purple-50 text-purple-800"
                    : "bg-background text-muted-foreground hover:bg-accent"
                }`}
              >
                Schedule later
              </button>
            </div>

            {scheduleMode === "schedule" && (
              <div className="space-y-2.5 pt-1">
                <label className="block text-xs font-semibold text-muted-foreground">
                  Date &amp; time to auto-publish
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    min={toDateTimeLocalValue(new Date())}
                    disabled={saving}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="mt-1 block w-full rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setPresetSchedule(1, 9, 0)}
                    className="rounded-md border bg-muted/40 px-2 py-1 text-[11px] font-medium hover:bg-accent cursor-pointer"
                  >
                    Tomorrow 9 AM
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setPresetSchedule(2, 10, 0)}
                    className="rounded-md border bg-muted/40 px-2 py-1 text-[11px] font-medium hover:bg-accent cursor-pointer"
                  >
                    +2 Days 10 AM
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setPresetSchedule(7, 9, 0)}
                    className="rounded-md border bg-muted/40 px-2 py-1 text-[11px] font-medium hover:bg-accent cursor-pointer"
                  >
                    Next Week
                  </button>
                </div>

                {scheduledAt && !Number.isNaN(new Date(scheduledAt).getTime()) && (
                  <p className="rounded-lg bg-purple-50 border border-purple-200 px-3 py-2 text-[11px] text-purple-900">
                    Will go live automatically on{" "}
                    <strong>
                      {new Date(scheduledAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </strong>
                    .
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        <BlogSearchAppearance
          title={title}
          metaTitle={metaTitle}
          metaDescription={metaDescription}
          primaryFocusKeyword={strategy.primaryFocusKeyword}
          content={contentMdx}
          featuredImageUrl={featuredImageUrl}
          previewPath={previewPath}
          onTitleChange={setMetaTitle}
          onDescriptionChange={setMetaDescription}
          disabled={saving || generating}
          activeIssue={activeIssue}
          onDismissIssue={() => setActiveIssue(null)}
        />

        <UrlIndexingSidebarPanel
          slug={slug}
          previewPath={previewPath}
          canonicalUrl={canonicalUrl}
          noIndex={noIndex}
          noFollow={noFollow}
          isPublished={initialData?.status === "PUBLISHED"}
          canPublish={canPublish}
          onSlugChange={setSlug}
          onAutoSlug={() => setSlug(autoSlugFromTitle())}
          onCanonicalChange={setCanonicalUrl}
          onNoIndexChange={setNoIndex}
          onNoFollowChange={setNoFollow}
          disabled={saving}
          activeIssue={activeIssue}
          onDismissIssue={() => setActiveIssue(null)}
        />

        <SocialSharingSidebarPanel
          title={title}
          metaTitle={metaTitle}
          metaDescription={metaDescription}
          featuredImageUrl={featuredImageUrl}
          imageMeta={featuredImageMeta}
          socialMeta={socialMeta}
          onChange={setSocialMeta}
          onImageBusyChange={setFeaturedBusy}
          disabled={saving}
          activeIssue={activeIssue}
          onDismissIssue={() => setActiveIssue(null)}
        />

        <SeoGeoChecklist
          title={title}
          slug={effectiveSlug}
          status={initialData?.status || "DRAFT"}
          metaTitle={metaTitle}
          metaDescription={metaDescription}
          content={contentMdx}
          articleSummary={articleSummary}
          keyTakeaways={keyTakeaways}
          featuredImageUrl={featuredImageUrl}
          featuredImageMeta={featuredImageMeta}
          socialMeta={socialMeta}
          tags={tags}
          hasShortcodes={blogCollegeSlugs(contentMdx).length > 0}
          faqCount={
            faqs.filter((faq) => faq.question.trim() && faq.answer.trim()).length
          }
          faqs={faqs}
          strategy={strategy}
          sources={sources}
          internalLinks={internalLinks}
          canonicalUrl={canonicalUrl}
          noIndex={noIndex}
          authorName={reviewedByName || "Admission Here Editorial"}
          reviewedByName={reviewedByName}
          factCheckedByName={factCheckedByName}
          nextReviewAt={nextReviewAt}
          outdatedFlag={outdatedFlag}
          duplicateTitleDetected={duplicateTitleDetected}
          cannibalizationCount={cannibalizationCount}
          activeIssueId={activeIssue?.id || null}
          onGoToField={handleGoToField}
          onActiveIssueResolved={() => setActiveIssue(null)}
          onQuickFix={handleQuickFix}
        />

        <ContentFreshnessSidebarPanel
          reviewFrequency={reviewFrequency}
          nextReviewAt={nextReviewAt}
          assignedReviewer={assignedReviewer}
          updatePriority={updatePriority}
          updateNotes={updateNotes}
          outdatedFlag={outdatedFlag}
          onChange={(patch) => {
            if (patch.reviewFrequency !== undefined) setReviewFrequency(patch.reviewFrequency);
            if (patch.nextReviewAt !== undefined) setNextReviewAt(patch.nextReviewAt);
            if (patch.assignedReviewer !== undefined) setAssignedReviewer(patch.assignedReviewer);
            if (patch.updatePriority !== undefined) setUpdatePriority(patch.updatePriority);
            if (patch.updateNotes !== undefined) setUpdateNotes(patch.updateNotes);
            if (patch.outdatedFlag !== undefined) setOutdatedFlag(patch.outdatedFlag);
          }}
          disabled={saving}
          activeIssue={activeIssue}
          onDismissIssue={() => setActiveIssue(null)}
        />

        <AuthorEditorialSidebarPanel
          editorialStatus={editorialStatus}
          reviewedByName={reviewedByName}
          reviewerDesignation={reviewerDesignation}
          factCheckedByName={factCheckedByName}
          authorId={initialData?.authorId}
          onChange={(patch) => {
            if (patch.editorialStatus !== undefined) setEditorialStatus(patch.editorialStatus);
            if (patch.reviewedByName !== undefined) setReviewedByName(patch.reviewedByName);
            if (patch.reviewerDesignation !== undefined) setReviewerDesignation(patch.reviewerDesignation);
            if (patch.factCheckedByName !== undefined) setFactCheckedByName(patch.factCheckedByName);
          }}
          disabled={saving}
          activeIssue={activeIssue}
          onDismissIssue={() => setActiveIssue(null)}
        />

        <section className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="font-bold text-sm">Likes &amp; comments</h2>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={likesEnabled}
              disabled={saving}
              onChange={(event) => setLikesEnabled(event.target.checked)}
            />
            Allow readers to like this article
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={commentsEnabled}
              disabled={saving}
              onChange={(event) => setCommentsEnabled(event.target.checked)}
            />
            Allow reader comments
          </label>
          <p className="text-xs text-muted-foreground">
            Comments appear immediately. You can hide or delete them from comment management. Save the article to apply these settings.
          </p>
          {initialData?.id ? (
            <Link
              href={`/admin/blogs/${initialData.id}/engagement`}
              className="inline-block rounded-lg border px-3 py-2 text-sm font-semibold text-primary"
            >
              Manage likes &amp; comments
            </Link>
          ) : (
            <p className="text-xs text-muted-foreground">
              Save this article first to open comment moderation.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
