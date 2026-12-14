"use client";

import { useEffect, useState } from "react";
import {
  Link2,
  Sparkles,
  Check,
  X,
  Plus,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Newspaper,
  ArrowUp,
  ArrowDown,
  Pencil,
} from "lucide-react";
import { BlogCollegeSelector } from "../BlogCollegeSelector";
import { FieldIssueBanner } from "./FieldIssueBanner";
import type {
  InternalLinksData,
  InternalLinkSuggestion,
  RelatedNewsLinkItem,
  SeoCheckResult,
} from "@/lib/blog-seo/types";

interface Props {
  blogId?: string;
  title: string;
  primaryFocusKeyword?: string;
  contentMdx: string;
  onContentChange: (value: string) => void;
  internalLinks: InternalLinksData;
  onInternalLinksChange: (next: InternalLinksData) => void;
  onOverlapAlert?: (duplicateTitle: boolean, cannibalizationCount: number) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

export function InternalLinkingPanel({
  blogId,
  title,
  primaryFocusKeyword,
  contentMdx,
  onContentChange,
  internalLinks,
  onInternalLinksChange,
  onOverlapAlert,
  disabled,
  activeIssue,
  forceOpenSignal,
  onDismissIssue,
}: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (forceOpenSignal) setOpen(true);
  }, [forceOpenSignal]);
  const [busy, setBusy] = useState(false);
  const [duplicateTitle, setDuplicateTitle] = useState<{ title: string; slug: string } | null>(null);
  const [cannibalization, setCannibalization] = useState<{ title: string; slug: string; reason: string }[]>([]);
  const [availableCourses, setAvailableCourses] = useState<{ slug: string; degree: string; fullName: string }[]>([]);
  const [availableExams, setAvailableExams] = useState<{ slug: string; name: string }[]>([]);
  const [availableBlogs, setAvailableBlogs] = useState<
    {
      id: string;
      slug: string;
      title: string;
      url?: string;
      imageUrl?: string | null;
      authorName?: string;
      publishedDate?: string;
    }[]
  >([]);
  const [relatedLinkInput, setRelatedLinkInput] = useState("");
  const [resolvingLink, setResolvingLink] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);

  const relatedNewsLinks = internalLinks.relatedNewsLinks || [];

  useEffect(() => {
    let active = true;
    const qs = blogId ? `?excludeId=${encodeURIComponent(blogId)}` : "";
    fetch(`/api/v1/cms/blogs/links-suggest${qs}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.blogs) return;
        setAvailableBlogs(data.blogs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [blogId]);

  function addRelatedNewsItem(item: RelatedNewsLinkItem) {
    const normalizedUrl = item.url.trim();
    if (!normalizedUrl) return;
    if (relatedNewsLinks.some((existing) => existing.url.trim() === normalizedUrl)) {
      setLinkError("This blog link is already added to Related News.");
      return;
    }
    setLinkError("");
    onInternalLinksChange({
      ...internalLinks,
      relatedNewsLinks: [...relatedNewsLinks, { ...item, url: normalizedUrl }],
    });
  }

  async function handleAddRelatedLink() {
    const raw = relatedLinkInput.trim();
    if (!raw) return;
    setLinkError("");
    setResolvingLink(true);
    try {
      const res = await fetch(
        `/api/v1/cms/blogs/links-suggest?url=${encodeURIComponent(raw)}`,
      );
      const data = res.ok ? await res.json() : null;
      const resolved = data?.resolved as
        | {
            url: string;
            title: string;
            imageUrl?: string;
            authorName?: string;
            publishedDate?: string;
          }
        | null
        | undefined;
      if (resolved) {
        addRelatedNewsItem({
          id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: resolved.url,
          title: resolved.title,
          imageUrl: resolved.imageUrl || "",
          authorName: resolved.authorName || "",
          publishedDate: resolved.publishedDate || "",
        });
      } else {
        const cleanUrl = raw.startsWith("/") || /^https?:\/\//i.test(raw) ? raw : `/blog/${raw}`;
        addRelatedNewsItem({
          id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: cleanUrl,
          title: "",
          imageUrl: "",
          authorName: "",
          publishedDate: "",
        });
      }
      setRelatedLinkInput("");
    } finally {
      setResolvingLink(false);
    }
  }

  function updateRelatedNewsItem(id: string, patch: Partial<RelatedNewsLinkItem>) {
    onInternalLinksChange({
      ...internalLinks,
      relatedNewsLinks: relatedNewsLinks.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  }

  function removeRelatedNewsItem(id: string) {
    onInternalLinksChange({
      ...internalLinks,
      relatedNewsLinks: relatedNewsLinks.filter((item) => item.id !== id),
    });
  }

  function moveRelatedNewsItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= relatedNewsLinks.length) return;
    const next = [...relatedNewsLinks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onInternalLinksChange({ ...internalLinks, relatedNewsLinks: next });
  }

  async function scanLinks() {
    setBusy(true);
    setOpen(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/links-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blogId,
          title,
          topic: primaryFocusKeyword || title,
          primaryFocusKeyword,
          contentHtml: contentMdx,
        }),
      });
      const data = await res.json();
      if (!res.ok) return;
      onInternalLinksChange({
        ...internalLinks,
        suggestions: data.suggestions || [],
      });
      setDuplicateTitle(data.duplicateTitleMatch || null);
      setCannibalization(data.cannibalizationMatches || []);
      onOverlapAlert?.(Boolean(data.duplicateTitleMatch), (data.cannibalizationMatches || []).length);
      if (data.entities) {
        setAvailableCourses(data.entities.courses || []);
        setAvailableExams(data.entities.exams || []);
        setAvailableBlogs(data.entities.blogs || []);
      }
    } finally {
      setBusy(false);
    }
  }

  function insertLinkIntoBody(s: InternalLinkSuggestion) {
    if (contentMdx.includes(`href="${s.targetUrl}"`)) {
      updateStatus(s.id, "INSERTED");
      return;
    }
    const anchorHtml = `<p>Explore related information: <a href="${s.targetUrl}">${s.anchorText}</a>.</p>`;
    onContentChange(`${contentMdx}\n${anchorHtml}`);
    updateStatus(s.id, "INSERTED");
  }

  function updateStatus(id: string, status: InternalLinkSuggestion["status"]) {
    onInternalLinksChange({
      ...internalLinks,
      suggestions: internalLinks.suggestions.map((s) =>
        s.id === id ? { ...s, status } : s,
      ),
    });
  }

  const isHighlighted = activeIssue?.fieldTarget === "links";

  return (
    <div id="field-links" className="space-y-4 rounded-xl">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      {/* Preserve existing Linked Colleges selector */}
      <BlogCollegeSelector content={contentMdx} onChange={onContentChange} />

      {/* Related News Sidebar Links (shown in the right sidebar on public blog page) */}
      <section className="rounded-xl border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Related News Sidebar Links
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Add related blog links shown in the &ldquo;Related News&rdquo; right sidebar on the published article. Leave empty to auto-show related published articles.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold">
            {relatedNewsLinks.length} added
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="flex gap-2">
            <input
              type="text"
              disabled={disabled || resolvingLink}
              value={relatedLinkInput}
              onChange={(e) => setRelatedLinkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAddRelatedLink();
                }
              }}
              placeholder="Paste related blog link or slug (e.g. /blog/jee-main-updates)"
              className="flex-1 min-w-0 rounded-lg border bg-background px-3 py-2"
            />
            <button
              type="button"
              disabled={disabled || resolvingLink || !relatedLinkInput.trim()}
              onClick={() => void handleAddRelatedLink()}
              className="shrink-0 rounded-lg bg-[#1a3068] hover:bg-[#142552] text-white px-3 py-2 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{resolvingLink ? "Adding…" : "Add Link"}</span>
            </button>
          </div>

          <select
            disabled={disabled}
            value=""
            aria-label="Pick existing published blog for Related News"
            onChange={(e) => {
              const chosen = availableBlogs.find((b) => b.id === e.target.value);
              if (!chosen) return;
              addRelatedNewsItem({
                id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                url: chosen.url || `/blog/${chosen.slug}`,
                title: chosen.title,
                imageUrl: chosen.imageUrl || "",
                authorName: chosen.authorName || "",
                publishedDate: chosen.publishedDate || "",
              });
            }}
            className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
          >
            <option value="">
              {availableBlogs.length > 0
                ? "Or select an existing published blog to add..."
                : "No other published blogs found yet"}
            </option>
            {availableBlogs.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </div>

        {linkError && <p className="text-xs text-red-600 font-medium">{linkError}</p>}

        {relatedNewsLinks.length > 0 && (
          <div className="divide-y rounded-lg border bg-background">
            {relatedNewsLinks.map((item, idx) => (
              <div key={item.id} className="p-3 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-bold text-foreground line-clamp-2">
                      {item.title || item.url}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {item.url}
                      {item.authorName ? ` · ${item.authorName}` : ""}
                      {item.publishedDate ? ` · ${item.publishedDate}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="h-10 w-14 rounded object-cover border mr-1"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => moveRelatedNewsItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="rounded border p-1 hover:bg-accent disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRelatedNewsItem(idx, 1)}
                      disabled={idx === relatedNewsLinks.length - 1}
                      aria-label="Move down"
                      className="rounded border p-1 hover:bg-accent disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingLinkId((cur) => (cur === item.id ? null : item.id))
                      }
                      aria-label="Edit custom label or thumbnail"
                      className="rounded border p-1 hover:bg-accent cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRelatedNewsItem(item.id)}
                      aria-label="Remove link"
                      className="rounded border p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {editingLinkId === item.id && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t">
                    <input
                      type="text"
                      value={item.title || ""}
                      onChange={(e) =>
                        updateRelatedNewsItem(item.id, { title: e.target.value })
                      }
                      placeholder="Custom headline (optional for internal blog links)"
                      className="rounded border px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={item.imageUrl || ""}
                      onChange={(e) =>
                        updateRelatedNewsItem(item.id, { imageUrl: e.target.value })
                      }
                      placeholder="Thumbnail image URL (optional)"
                      className="rounded border px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={item.authorName || ""}
                      onChange={(e) =>
                        updateRelatedNewsItem(item.id, { authorName: e.target.value })
                      }
                      placeholder="Author name (optional)"
                      className="rounded border px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={item.publishedDate || ""}
                      onChange={(e) =>
                        updateRelatedNewsItem(item.id, { publishedDate: e.target.value })
                      }
                      placeholder="Date label (e.g. Dec 14, 2026)"
                      className="rounded border px-2.5 py-1.5"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <Link2 className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Smart Internal Linking &amp; Related Educational Pages
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Suggests only real verified Colleges, Courses, Exams &amp; Blogs from your database ({internalLinks.suggestions.length} suggestions).
              </p>
            </div>
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => void scanLinks()}
            className="rounded-lg bg-[#1a3068] hover:bg-[#142552] text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{busy ? "Scanning DB…" : "Scan & Suggest Links"}</span>
          </button>
        </div>

        {(duplicateTitle || cannibalization.length > 0) && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
            {duplicateTitle && (
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Duplicate Title Detected: matches &ldquo;{duplicateTitle.title}&rdquo; (/blog/{duplicateTitle.slug})
              </p>
            )}
            {cannibalization.map((c) => (
              <p key={c.slug} className="text-[11px]">
                Cannibalization Alert: <strong>{c.title}</strong> — {c.reason}
              </p>
            ))}
          </div>
        )}

        {open && (
          <div className="space-y-4 pt-2 border-t text-xs">
            {/* Suggested Links Table */}
            {internalLinks.suggestions.length > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {internalLinks.suggestions
                  .filter((s) => s.status !== "REJECTED")
                  .map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg border bg-background p-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                            {s.targetType}
                          </span>
                          <span className="font-semibold text-foreground truncate">
                            {s.targetTitle}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{s.targetUrl}</span>
                        </div>
                        <input
                          type="text"
                          value={s.anchorText}
                          onChange={(e) =>
                            onInternalLinksChange({
                              ...internalLinks,
                              suggestions: internalLinks.suggestions.map((item) =>
                                item.id === s.id
                                  ? { ...item, anchorText: e.target.value }
                                  : item,
                              ),
                            })
                          }
                          className="w-full rounded border bg-muted/20 px-2 py-1 text-[11px]"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          {s.relevanceExplanation}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => insertLinkIntoBody(s)}
                          className="rounded border border-primary px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/5 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          {s.status === "INSERTED" ? "Inserted" : "Insert"}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(s.id, "APPROVED")}
                          aria-label="Approve link"
                          className="rounded border p-1 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(s.id, "REJECTED")}
                          aria-label="Reject link"
                          className="rounded border p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground">
                Click <strong>Scan &amp; Suggest Links</strong> to inspect real colleges, courses, exams, and published articles relevant to this draft.
              </p>
            )}

            {/* Quick Linked Entities Pickers */}
            {(availableExams.length > 0 || availableCourses.length > 0 || availableBlogs.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t">
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Linked Entrance Exams
                  </label>
                  <select
                    multiple
                    value={internalLinks.relatedExamSlugs}
                    onChange={(e) =>
                      onInternalLinksChange({
                        ...internalLinks,
                        relatedExamSlugs: Array.from(e.target.selectedOptions, (o) => o.value),
                      })
                    }
                    className="w-full h-24 rounded-lg border bg-background p-1 text-[11px]"
                  >
                    {availableExams.map((ex) => (
                      <option key={ex.slug} value={ex.slug}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Linked Courses
                  </label>
                  <select
                    multiple
                    value={internalLinks.relatedCourseSlugs}
                    onChange={(e) =>
                      onInternalLinksChange({
                        ...internalLinks,
                        relatedCourseSlugs: Array.from(e.target.selectedOptions, (o) => o.value),
                      })
                    }
                    className="w-full h-24 rounded-lg border bg-background p-1 text-[11px]"
                  >
                    {availableCourses.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.degree} — {c.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Related Blog Guides
                  </label>
                  <select
                    multiple
                    value={internalLinks.relatedBlogIds}
                    onChange={(e) =>
                      onInternalLinksChange({
                        ...internalLinks,
                        relatedBlogIds: Array.from(e.target.selectedOptions, (o) => o.value),
                      })
                    }
                    className="w-full h-24 rounded-lg border bg-background p-1 text-[11px]"
                  >
                    {availableBlogs.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
