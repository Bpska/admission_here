"use client";

import Link from "next/link";
import { Globe, Share2, RefreshCw, UserCheck, AlertTriangle } from "lucide-react";
import { FieldIssueBanner } from "./FieldIssueBanner";
import { ImageUploadField } from "../ImageUploadField";
import { SelectWithCustom } from "./SelectWithCustom";
import {
  EDITORIAL_STATUS_OPTIONS,
  REVIEW_FREQUENCY_OPTIONS,
  type FeaturedImageMeta,
  type SeoCheckResult,
  type SocialMeta,
} from "@/lib/blog-seo/types";

interface UrlIndexingProps {
  slug: string;
  previewPath: string;
  canonicalUrl: string;
  noIndex: boolean;
  noFollow: boolean;
  isPublished: boolean;
  canPublish: boolean;
  onSlugChange: (val: string) => void;
  onAutoSlug: () => void;
  onCanonicalChange: (val: string) => void;
  onNoIndexChange: (val: boolean) => void;
  onNoFollowChange: (val: boolean) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  onDismissIssue?: () => void;
}

export function UrlIndexingSidebarPanel({
  slug,
  previewPath,
  canonicalUrl,
  noIndex,
  noFollow,
  isPublished,
  canPublish,
  onSlugChange,
  onAutoSlug,
  onCanonicalChange,
  onNoIndexChange,
  onNoFollowChange,
  disabled,
  activeIssue,
  onDismissIssue,
}: UrlIndexingProps) {
  const isHighlighted = activeIssue?.fieldTarget === "urlIndexing";
  return (
    <section id="field-urlIndexing" className="space-y-3 rounded-xl border bg-card p-5 text-xs">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <h2 className="font-bold text-sm flex items-center gap-1.5">
        <Globe className="w-4 h-4 text-primary" />
        <span>URL &amp; Indexing Settings</span>
      </h2>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="font-semibold text-muted-foreground">URL Slug</label>
          <button
            type="button"
            disabled={disabled}
            onClick={onAutoSlug}
            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
          >
            Auto-generate from title
          </button>
        </div>
        <input
          type="text"
          disabled={disabled}
          value={slug}
          onChange={(e) =>
            onSlugChange(
              e.target.value
                .toLowerCase()
                .replace(/[^\w\s-]/g, "")
                .replace(/\s+/g, "-"),
            )
          }
          placeholder="best-engineering-colleges-odisha-2027"
          className={`w-full rounded-lg border bg-background px-3 py-1.5 font-mono text-[11px] ${
            isHighlighted ? "seo-input-error" : ""
          }`}
        />
        <p className="text-[11px] text-muted-foreground break-all">
          Public URL: <strong className="text-foreground">{previewPath}</strong>
        </p>
        {isPublished && (
          <p className="text-[11px] text-emerald-700">
            Changing a published slug automatically saves a permanent redirect to preserve SEO equity.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label className="block font-semibold text-muted-foreground">
          Canonical URL Override (optional)
        </label>
        <input
          type="url"
          disabled={disabled}
          value={canonicalUrl}
          onChange={(e) => onCanonicalChange(e.target.value)}
          placeholder="Leave blank for automatic self-referencing canonical URL"
          className="w-full rounded-lg border bg-background px-3 py-1.5"
        />
      </div>

      {canPublish && (
        <div className="space-y-2 pt-1 border-t">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              disabled={disabled}
              checked={noIndex}
              onChange={(e) => {
                if (
                  e.target.checked &&
                  isPublished &&
                  !window.confirm(
                    "Enabling noindex on a published article will remove it from search engines and the XML sitemap. Continue?",
                  )
                ) {
                  return;
                }
                onNoIndexChange(e.target.checked);
              }}
            />
            <span>Set robots to <code className="font-mono">noindex</code> (exclude from XML sitemap)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              disabled={disabled}
              checked={noFollow}
              onChange={(e) => onNoFollowChange(e.target.checked)}
            />
            <span>Set robots to <code className="font-mono">nofollow</code></span>
          </label>
          {isPublished && noIndex && (
            <p className="rounded bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Warning: Article is published but hidden from search indexing.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

interface SocialSidebarProps {
  title: string;
  metaTitle: string;
  metaDescription: string;
  featuredImageUrl: string;
  imageMeta: FeaturedImageMeta;
  socialMeta: SocialMeta;
  onChange: (next: SocialMeta) => void;
  onImageBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  onDismissIssue?: () => void;
}

export function SocialSharingSidebarPanel({
  title,
  metaTitle,
  metaDescription,
  featuredImageUrl,
  imageMeta,
  socialMeta,
  onChange,
  onImageBusyChange,
  disabled,
  activeIssue,
  onDismissIssue,
}: SocialSidebarProps) {
  const effectiveTitle = socialMeta.ogTitle.trim() || metaTitle.trim() || title.trim();
  const effectiveDesc =
    socialMeta.ogDescription.trim() || metaDescription.trim() || "Read verified college & admission guidance on Admission Here.";
  const effectiveImg =
    socialMeta.ogImage.trim() || imageMeta.socialImageUrl.trim() || featuredImageUrl.trim() || "/logo.png";
  const isHighlighted = activeIssue?.fieldTarget === "social";

  return (
    <section id="field-social" className="space-y-3 rounded-xl border bg-card p-5 text-xs">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <h2 className="font-bold text-sm flex items-center gap-1.5">
        <Share2 className="w-4 h-4 text-primary" />
        <span>Social Sharing (OG / X / WhatsApp)</span>
      </h2>

      <div className="space-y-2">
        <input
          type="text"
          disabled={disabled}
          value={socialMeta.ogTitle}
          onChange={(e) => onChange({ ...socialMeta, ogTitle: e.target.value })}
          placeholder={`OG Title (defaults to "${effectiveTitle.slice(0, 40)}...")`}
          className="w-full rounded-lg border bg-background px-3 py-1.5"
        />
        <textarea
          rows={2}
          disabled={disabled}
          value={socialMeta.ogDescription}
          onChange={(e) => onChange({ ...socialMeta, ogDescription: e.target.value })}
          placeholder="OG Description (defaults to SEO Meta Description)"
          className="w-full rounded-lg border bg-background p-2"
        />
        <ImageUploadField
          label="Custom Social Sharing Image (optional · 1200×630 recommended)"
          purpose="blogs"
          values={socialMeta.ogImage ? [socialMeta.ogImage] : []}
          onChange={(vals) => onChange({ ...socialMeta, ogImage: vals[0] || "" })}
          disabled={disabled}
          onBusyChange={onImageBusyChange || (() => {})}
        />
      </div>

      <details className="rounded-lg border bg-background p-2.5">
        <summary className="cursor-pointer font-semibold">
          Preview Facebook, X, LinkedIn &amp; WhatsApp Cards
        </summary>
        <div className="mt-2.5 space-y-2">
          <div className="overflow-hidden rounded-lg border">
            <img
              src={effectiveImg}
              alt={effectiveTitle || "Social preview"}
              className="h-32 w-full object-cover bg-slate-100"
            />
            <div className="p-2.5 bg-slate-50 dark:bg-slate-900">
              <p className="text-[10px] uppercase text-muted-foreground">admissionhere.in</p>
              <p className="font-bold text-xs line-clamp-2">{effectiveTitle || "Article title"}</p>
              <p className="text-[11px] text-muted-foreground line-clamp-2">{effectiveDesc}</p>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Illustrative preview only — individual platforms format cards dynamically.
          </p>
        </div>
      </details>
    </section>
  );
}

interface FreshnessProps {
  reviewFrequency: string;
  nextReviewAt: string;
  assignedReviewer: string;
  updatePriority: string;
  updateNotes: string;
  outdatedFlag: boolean;
  lastUpdatedAt?: string | Date | null;
  onChange: (patch: {
    reviewFrequency?: string;
    nextReviewAt?: string;
    assignedReviewer?: string;
    updatePriority?: string;
    updateNotes?: string;
    outdatedFlag?: boolean;
  }) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  onDismissIssue?: () => void;
}

export function ContentFreshnessSidebarPanel({
  reviewFrequency,
  nextReviewAt,
  assignedReviewer,
  updatePriority,
  updateNotes,
  outdatedFlag,
  onChange,
  disabled,
  activeIssue,
  onDismissIssue,
}: FreshnessProps) {
  function applyPresetFrequency(freq: string) {
    const d = new Date();
    if (freq === "DAILY") d.setDate(d.getDate() + 1);
    else if (freq === "WEEKLY") d.setDate(d.getDate() + 7);
    else if (freq === "MONTHLY") d.setMonth(d.getMonth() + 1);
    else if (freq === "QUARTERLY") d.setMonth(d.getMonth() + 3);
    else if (freq === "ANNUALLY") d.setFullYear(d.getFullYear() + 1);
    onChange({
      reviewFrequency: freq,
      ...(freq === "NONE"
        ? { nextReviewAt: "" }
        : freq !== "CUSTOM"
          ? { nextReviewAt: d.toISOString().slice(0, 10) }
          : {}),
    });
  }

  const isHighlighted = activeIssue?.fieldTarget === "freshness";

  return (
    <section id="field-freshness" className="space-y-3 rounded-xl border bg-card p-5 text-xs">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-sm flex items-center gap-1.5">
          <RefreshCw className="w-4 h-4 text-primary" />
          <span>Content Freshness</span>
        </h2>
        <Link href="/admin/seo-geo" className="text-[11px] font-semibold text-primary hover:underline">
          SEO Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-muted-foreground mb-1">
            Review Frequency
          </label>
          <SelectWithCustom
            ariaLabel="Review Frequency"
            disabled={disabled}
            value={reviewFrequency}
            options={REVIEW_FREQUENCY_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(val) => applyPresetFrequency(val)}
            className="w-full rounded-lg border bg-background px-2 py-1.5"
            customPlaceholder="Write custom frequency (e.g. Bi-Weekly)..."
            maxLength={30}
          />
        </div>
        <div>
          <label className="block font-semibold text-muted-foreground mb-1">
            Next Review Date
          </label>
          <input
            type="date"
            disabled={disabled || reviewFrequency === "NONE"}
            value={nextReviewAt}
            onChange={(e) => onChange({ nextReviewAt: e.target.value })}
            className={`w-full rounded-lg border bg-background px-2 py-1.5 ${
              isHighlighted ? "seo-input-error" : ""
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          disabled={disabled}
          value={assignedReviewer}
          onChange={(e) => onChange({ assignedReviewer: e.target.value })}
          placeholder="Assigned reviewer"
          className="rounded-lg border bg-background px-2.5 py-1.5"
        />
        <SelectWithCustom
          ariaLabel="Update Priority"
          disabled={disabled}
          value={updatePriority}
          options={[
            { value: "NORMAL", label: "Priority: Normal" },
            { value: "HIGH", label: "Priority: High (Time-Sensitive)" },
            { value: "LOW", label: "Priority: Low (Evergreen)" },
          ]}
          onChange={(val) => onChange({ updatePriority: val })}
          className="w-full rounded-lg border bg-background px-2 py-1.5"
          customPlaceholder="Write custom priority..."
          maxLength={30}
        />
      </div>

      <label className="flex items-center gap-2 cursor-pointer text-amber-800 font-semibold">
        <input
          type="checkbox"
          disabled={disabled}
          checked={outdatedFlag}
          onChange={(e) => onChange({ outdatedFlag: e.target.checked })}
        />
        <span>Flag article as containing outdated info</span>
      </label>

      <textarea
        rows={2}
        disabled={disabled}
        value={updateNotes}
        onChange={(e) => onChange({ updateNotes: e.target.value })}
        placeholder="Update notes (dates, fees or circulars due for verification)"
        className="w-full rounded-lg border bg-background p-2"
      />
    </section>
  );
}

interface AuthorEditorialProps {
  editorialStatus: string;
  reviewedByName: string;
  reviewerDesignation: string;
  factCheckedByName: string;
  authorId?: string;
  onChange: (patch: {
    editorialStatus?: string;
    reviewedByName?: string;
    reviewerDesignation?: string;
    factCheckedByName?: string;
  }) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  onDismissIssue?: () => void;
}

export function AuthorEditorialSidebarPanel({
  editorialStatus,
  reviewedByName,
  reviewerDesignation,
  factCheckedByName,
  authorId,
  onChange,
  disabled,
  activeIssue,
  onDismissIssue,
}: AuthorEditorialProps) {
  const isHighlighted = activeIssue?.fieldTarget === "author";
  return (
    <section id="field-author" className="space-y-3 rounded-xl border bg-card p-5 text-xs">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-sm flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-primary" />
          <span>Author &amp; Editorial Review</span>
        </h2>
        {authorId && (
          <Link
            href={`/author/${authorId}`}
            target="_blank"
            className="text-[11px] font-semibold text-primary hover:underline"
          >
            Author profile
          </Link>
        )}
      </div>

      <div>
        <label className="block font-semibold text-muted-foreground mb-1">
          Editorial Workflow Status
        </label>
        <SelectWithCustom
          ariaLabel="Editorial Workflow Status"
          disabled={disabled}
          value={editorialStatus}
          options={EDITORIAL_STATUS_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
          onChange={(val) => onChange({ editorialStatus: val })}
          className="w-full rounded-lg border bg-background px-2.5 py-2 font-semibold"
          customPlaceholder="Write custom workflow status..."
          maxLength={40}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          disabled={disabled}
          value={reviewedByName}
          onChange={(e) => onChange({ reviewedByName: e.target.value })}
          placeholder="Reviewed By (actual reviewer)"
          className={`rounded-lg border bg-background px-2.5 py-1.5 ${
            isHighlighted ? "seo-input-error" : ""
          }`}
        />
        <input
          type="text"
          disabled={disabled}
          value={reviewerDesignation}
          onChange={(e) => onChange({ reviewerDesignation: e.target.value })}
          placeholder="Reviewer Designation"
          className="rounded-lg border bg-background px-2.5 py-1.5"
        />
      </div>

      <input
        type="text"
        disabled={disabled}
        value={factCheckedByName}
        onChange={(e) => onChange({ factCheckedByName: e.target.value })}
        placeholder="Fact-Checked By (leave blank if unverified)"
        className="w-full rounded-lg border bg-background px-2.5 py-1.5"
      />
      <p className="text-[11px] text-muted-foreground">
        Only enter reviewer or fact-checker names when an actual editorial review occurred.
      </p>
    </section>
  );
}
