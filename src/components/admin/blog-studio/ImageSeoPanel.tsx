"use client";

import { useEffect, useState } from "react";
import { ImageIcon, ChevronDown, ChevronUp } from "lucide-react";
import { ImageUploadField } from "../ImageUploadField";
import { SelectWithCustom } from "./SelectWithCustom";
import { FieldIssueBanner } from "./FieldIssueBanner";
import type { FeaturedImageMeta, SeoCheckResult } from "@/lib/blog-seo/types";

interface Props {
  featuredImageUrl: string;
  imageMeta: FeaturedImageMeta;
  onImageUrlChange: (url: string) => void;
  onImageMetaChange: (next: FeaturedImageMeta) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

export function ImageSeoPanel({
  featuredImageUrl,
  imageMeta,
  onImageUrlChange,
  onImageMetaChange,
  onBusyChange,
  disabled,
  activeIssue,
  forceOpenSignal,
  onDismissIssue,
}: Props) {
  const [seoOpen, setSeoOpen] = useState(false);

  useEffect(() => {
    if (forceOpenSignal) setSeoOpen(true);
  }, [forceOpenSignal]);

  const isHighlighted = activeIssue?.fieldTarget === "image";

  return (
    <section id="field-image" className="rounded-xl border bg-card p-4 space-y-3">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <ImageUploadField
        label="Featured image (optional)"
        purpose="blogs"
        values={featuredImageUrl ? [featuredImageUrl] : []}
        onChange={(values) => onImageUrlChange(values[0] || "")}
        disabled={disabled}
        onBusyChange={onBusyChange}
      />

      <button
        type="button"
        onClick={() => setSeoOpen((p) => !p)}
        className="w-full flex items-center justify-between text-xs font-semibold text-primary hover:underline cursor-pointer pt-1"
      >
        <span className="flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5" />
          Featured Image SEO, ALT Text, Crop &amp; Attribution Settings
        </span>
        {seoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {seoOpen && (
        <div className="space-y-3 border-t pt-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <label className="font-semibold text-muted-foreground">
              Visual ALT Text (describe what the image actually shows)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                disabled={disabled}
                checked={Boolean(imageMeta.isDecorative)}
                onChange={(e) =>
                  onImageMetaChange({
                    ...imageMeta,
                    isDecorative: e.target.checked,
                    ...(e.target.checked ? { altText: "" } : {}),
                  })
                }
              />
              <span>Decorative image (empty ALT)</span>
            </label>
          </div>
          <input
            type="text"
            disabled={disabled || imageMeta.isDecorative}
            value={imageMeta.altText}
            onChange={(e) => onImageMetaChange({ ...imageMeta, altText: e.target.value })}
            placeholder="e.g. Main academic building and courtyard at IIT Bhubaneswar campus"
            className={`w-full rounded-lg border bg-background px-3 py-2 ${
              isHighlighted ? "seo-input-error" : ""
            }`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image File Name
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.fileName}
                onChange={(e) => onImageMetaChange({ ...imageMeta, fileName: e.target.value })}
                placeholder="odisha-engineering-campus.webp"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Title Attribute
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.title}
                onChange={(e) => onImageMetaChange({ ...imageMeta, title: e.target.value })}
                placeholder="Optional hover title"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Caption
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.caption}
                onChange={(e) => onImageMetaChange({ ...imageMeta, caption: e.target.value })}
                placeholder="Displayed below the featured cover"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Description
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.description}
                onChange={(e) => onImageMetaChange({ ...imageMeta, description: e.target.value })}
                placeholder="Longer contextual image note"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Credit / Photographer
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.credit}
                onChange={(e) => onImageMetaChange({ ...imageMeta, credit: e.target.value })}
                placeholder="e.g. Institutional Press Kit"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Source URL
              </label>
              <input
                type="url"
                disabled={disabled}
                value={imageMeta.sourceUrl}
                onChange={(e) => onImageMetaChange({ ...imageMeta, sourceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                License Information
              </label>
              <input
                type="text"
                disabled={disabled}
                value={imageMeta.license}
                onChange={(e) => onImageMetaChange({ ...imageMeta, license: e.target.value })}
                placeholder="e.g. Official Media Release / CC-BY"
                className="w-full rounded-lg border bg-background px-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="Dedicated Social Sharing Image (optional · 1200×630 recommended)"
                purpose="blogs"
                values={imageMeta.socialImageUrl ? [imageMeta.socialImageUrl] : []}
                onChange={(vals) =>
                  onImageMetaChange({ ...imageMeta, socialImageUrl: vals[0] || "" })
                }
                disabled={disabled}
                onBusyChange={onBusyChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Image Focal Point
              </label>
              <SelectWithCustom
                ariaLabel="Image Focal Point"
                disabled={disabled}
                value={imageMeta.focalPoint}
                options={[
                  { value: "center", label: "Center (default)" },
                  { value: "top", label: "Top" },
                  { value: "bottom", label: "Bottom" },
                  { value: "left", label: "Left" },
                  { value: "right", label: "Right" },
                ]}
                onChange={(val) => onImageMetaChange({ ...imageMeta, focalPoint: val })}
                className="w-full rounded-lg border bg-background px-2.5 py-1.5"
                customPlaceholder="Write custom focal point (e.g. 50% 25%)..."
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Crop Aspect Ratio
              </label>
              <SelectWithCustom
                ariaLabel="Crop Aspect Ratio"
                disabled={disabled}
                value={imageMeta.cropPreset}
                options={[
                  { value: "16:9", label: "16:9 Widescreen Cover" },
                  { value: "1200x630", label: "1.91:1 Open Graph (1200×630)" },
                  { value: "4:3", label: "4:3 Standard" },
                  { value: "auto", label: "Original Natural Aspect" },
                ]}
                onChange={(val) => onImageMetaChange({ ...imageMeta, cropPreset: val })}
                className="w-full rounded-lg border bg-background px-2.5 py-1.5"
                customPlaceholder="Write custom aspect ratio (e.g. 1:1)..."
              />
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Uploads are automatically compressed to WebP where smaller, deduplicated by SHA-256, and verified for MIME type &amp; dimensions.
          </p>
        </div>
      )}
    </section>
  );
}
