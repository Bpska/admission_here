"use client";

import { useEffect, useState } from "react";
import { Compass, ChevronDown, ChevronUp } from "lucide-react";
import { FieldIssueBanner } from "./FieldIssueBanner";
import { SelectWithCustom } from "./SelectWithCustom";
import {
  ARTICLE_TYPE_OPTIONS,
  SEARCH_INTENT_OPTIONS,
  TARGET_AUDIENCE_OPTIONS,
  TARGET_LOCATION_OPTIONS,
  type ContentStrategyData,
  type SeoCheckResult,
} from "@/lib/blog-seo/types";

interface Props {
  strategy: ContentStrategyData;
  onChange: (next: ContentStrategyData) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

export function ContentStrategyPanel({
  strategy,
  onChange,
  disabled,
  activeIssue,
  forceOpenSignal,
  onDismissIssue,
}: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (forceOpenSignal) setOpen(true);
  }, [forceOpenSignal]);

  const toggleMulti = (
    field: "searchIntents" | "targetAudiences" | "targetLocations",
    val: string,
  ) => {
    const current = strategy[field];
    const next = current.includes(val)
      ? current.filter((v) => v !== val)
      : [...current, val];
    onChange({
      ...strategy,
      [field]: next,
      ...(field === "searchIntents" && (!next.includes(strategy.primaryIntent) || !strategy.primaryIntent)
        ? { primaryIntent: next[0] || "Informational" }
        : {}),
    });
  };

  const isHighlighted = activeIssue?.fieldTarget === "strategy";

  return (
    <section id="field-strategy" className="rounded-xl border bg-card p-5 space-y-4">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Compass className="h-4 w-4 text-primary" />
            <span>Content Strategy &amp; Search Intent</span>
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {strategy.articleType} · Primary Intent: {strategy.primaryIntent || "Not set"} ·{" "}
            {strategy.isEvergreen ? "Evergreen" : strategy.academicYear || "All years"} ·{" "}
            {strategy.targetLocations.join(", ") || "India"}
          </p>
        </div>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="space-y-4 pt-2 border-t text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Main Blog Topic
              </label>
              <input
                type="text"
                disabled={disabled}
                value={strategy.mainTopic}
                onChange={(e) => onChange({ ...strategy, mainTopic: e.target.value })}
                placeholder="e.g. Engineering Admissions in Odisha"
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Primary Focus Keyword
              </label>
              <input
                type="text"
                disabled={disabled}
                value={strategy.primaryFocusKeyword}
                onChange={(e) =>
                  onChange({ ...strategy, primaryFocusKeyword: e.target.value })
                }
                placeholder="e.g. best engineering colleges in odisha 2027"
                className={`w-full rounded-lg border bg-background px-3 py-2 ${
                  isHighlighted ? "seo-input-error" : ""
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Article Type
              </label>
              <SelectWithCustom
                ariaLabel="Article Type"
                disabled={disabled}
                value={strategy.articleType}
                options={ARTICLE_TYPE_OPTIONS.map((type) => ({ value: type, label: type }))}
                onChange={(val) => onChange({ ...strategy, articleType: val })}
                customPlaceholder="Write custom article type..."
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Primary Search Intent
              </label>
              <SelectWithCustom
                ariaLabel="Primary Search Intent"
                disabled={disabled}
                value={strategy.primaryIntent}
                options={SEARCH_INTENT_OPTIONS.map((intent) => ({ value: intent, label: intent }))}
                onChange={(val) =>
                  onChange({
                    ...strategy,
                    primaryIntent: val,
                    searchIntents:
                      val && !strategy.searchIntents.includes(val)
                        ? [val, ...strategy.searchIntents]
                        : strategy.searchIntents,
                  })
                }
                customPlaceholder="Write custom search intent..."
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Academic Session / Evergreen
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={disabled || strategy.isEvergreen}
                  value={strategy.isEvergreen ? "Evergreen" : strategy.academicYear}
                  onChange={(e) => onChange({ ...strategy, academicYear: e.target.value })}
                  placeholder="2027 or 2027-28"
                  className="w-full rounded-lg border bg-background px-2.5 py-2 disabled:opacity-50"
                />
                <label className="flex items-center gap-1 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={strategy.isEvergreen}
                    onChange={(e) =>
                      onChange({ ...strategy, isEvergreen: e.target.checked })
                    }
                  />
                  <span>Evergreen</span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <p className="font-semibold text-muted-foreground mb-1.5">
              Search Intents Covered (select applicable)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SEARCH_INTENT_OPTIONS.map((intent) => {
                const active = strategy.searchIntents.includes(intent);
                return (
                  <button
                    key={intent}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleMulti("searchIntents", intent)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "bg-background text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {intent}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-semibold text-muted-foreground mb-1.5">Target Audience</p>
            <div className="flex flex-wrap gap-1.5">
              {TARGET_AUDIENCE_OPTIONS.map((aud) => {
                const active = strategy.targetAudiences.includes(aud);
                return (
                  <button
                    key={aud}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleMulti("targetAudiences", aud)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "bg-background text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {aud}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              disabled={disabled}
              value={strategy.customAudience}
              onChange={(e) => onChange({ ...strategy, customAudience: e.target.value })}
              placeholder="Optional custom audience (e.g. Lateral Entry Diploma Holders)"
              className="mt-2 w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <p className="font-semibold text-muted-foreground mb-1.5">Target Location</p>
            <div className="flex flex-wrap gap-1.5">
              {TARGET_LOCATION_OPTIONS.map((loc) => {
                const active = strategy.targetLocations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleMulti("targetLocations", loc)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      active
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "bg-background text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              disabled={disabled}
              value={strategy.customLocation}
              onChange={(e) => onChange({ ...strategy, customLocation: e.target.value })}
              placeholder="Optional custom location (city, state, or country)"
              className="mt-2 w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Writing Tone
              </label>
              <SelectWithCustom
                ariaLabel="Writing Tone"
                disabled={disabled}
                value={strategy.writingTone}
                options={[
                  { value: "Clear, authoritative & student-friendly", label: "Authoritative & Student-Friendly" },
                  { value: "Objective analytical & data-focused", label: "Analytical & Data-Focused" },
                  { value: "Concise news update", label: "Concise News Update" },
                  { value: "Step-by-step guidance", label: "Step-by-Step Counselling Tone" },
                ]}
                onChange={(val) => onChange({ ...strategy, writingTone: val })}
                customPlaceholder="Write your own writing tone..."
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Content Depth
              </label>
              <SelectWithCustom
                ariaLabel="Content Depth"
                disabled={disabled}
                value={strategy.contentDepth}
                options={[
                  { value: "Brief Update", label: "Brief Update (400-700 words)" },
                  { value: "Comprehensive Guide", label: "Comprehensive Guide (1000-1800 words)" },
                  { value: "Deep-Dive Pillar Resource", label: "Deep-Dive Pillar Resource (2000+ words)" },
                ]}
                onChange={(val) => onChange({ ...strategy, contentDepth: val })}
                customPlaceholder="Write custom content depth..."
              />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Content Language
              </label>
              <SelectWithCustom
                ariaLabel="Content Language"
                disabled={disabled}
                value={strategy.contentLanguage}
                options={[
                  { value: "English", label: "English" },
                  { value: "Hindi", label: "Hindi" },
                  { value: "Odia", label: "Odia" },
                  { value: "Bengali", label: "Bengali" },
                  { value: "Telugu", label: "Telugu" },
                  { value: "Tamil", label: "Tamil" },
                ]}
                onChange={(val) => onChange({ ...strategy, contentLanguage: val })}
                customPlaceholder="Write custom language..."
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
