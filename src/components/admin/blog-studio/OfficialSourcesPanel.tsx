"use client";

import { useEffect, useState } from "react";
import { FieldIssueBanner } from "./FieldIssueBanner";
import { SelectWithCustom } from "./SelectWithCustom";
import { createClientId } from "@/lib/client-id";
import {
  ShieldCheck,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type {
  OfficialSourceItem,
  SeoCheckResult,
  SourceVerificationStatus,
} from "@/lib/blog-seo/types";

interface Props {
  sources: OfficialSourceItem[];
  onChange: (next: OfficialSourceItem[]) => void;
  onInsertCitation: (htmlSnippet: string) => void;
  defaultVerifierName: string;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

const PRESET_BODIES = [
  { name: "OJEE Official Portal", org: "OJEE", url: "https://ojee.nic.in/", type: "State Counselling Authority" },
  { name: "JoSAA Counselling Portal", org: "JoSAA", url: "https://josaa.nic.in/", type: "National Counselling Authority" },
  { name: "NTA Examinations", org: "National Testing Agency", url: "https://www.nta.ac.in/", type: "Examination Agency" },
  { name: "NIRF Rankings Portal", org: "Ministry of Education / NIRF", url: "https://www.nirfindia.org/", type: "National Ranking Framework" },
  { name: "UGC Official Website", org: "University Grants Commission", url: "https://www.ugc.gov.in/", type: "Statutory Body" },
  { name: "AICTE Official Portal", org: "AICTE", url: "https://www.aicte-india.org/", type: "Statutory Body" },
  { name: "MCC Medical Counselling", org: "MCC", url: "https://mcc.nic.in/", type: "Medical Counselling Authority" },
];

export function OfficialSourcesPanel({
  sources,
  onChange,
  onInsertCitation,
  defaultVerifierName,
  disabled,
  activeIssue,
  forceOpenSignal,
  onDismissIssue,
}: Props) {
  const [open, setOpen] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);

  useEffect(() => {
    if (forceOpenSignal) setOpen(true);
  }, [forceOpenSignal]);

  function addBlankSource(preset?: (typeof PRESET_BODIES)[number]) {
    const item: OfficialSourceItem = {
      id: createClientId(),
      name: preset?.name || "",
      organization: preset?.org || "",
      url: preset?.url || "",
      sourceType: preset?.type || "Official Notification",
      referencedClaim: "",
      publishedDate: "",
      lastVerifiedDate: "",
      status: "PENDING_REVIEW",
      verifiedBy: "",
      notes: "",
    };
    onChange([item, ...sources]);
    setOpen(true);
  }

  async function verifyUrlAvailability(source: OfficialSourceItem) {
    if (!source.url.trim() || checkingId) return;
    setCheckingId(source.id);
    try {
      const res = await fetch("/api/v1/cms/blogs/verify-source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verifySource", url: source.url.trim() }),
      });
      const data = await res.json();
      onChange(
        sources.map((s) =>
          s.id === source.id
            ? {
                ...s,
                httpStatus: data.status ?? null,
                lastCheckedAt: data.checkedAt || new Date().toISOString(),
                notes: data.note || s.notes,
                status: data.reachable === false && s.status === "PENDING_REVIEW" ? "UNVERIFIED" : s.status,
              }
            : s,
        ),
      );
    } finally {
      setCheckingId(null);
    }
  }

  function updateField(id: string, patch: Partial<OfficialSourceItem>) {
    onChange(sources.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  const verifiedCount = sources.filter((s) => s.status === "VERIFIED").length;

  const isHighlighted = activeIssue?.fieldTarget === "sources";

  return (
    <section id="field-sources" className="rounded-xl border bg-card p-5 space-y-4">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <ShieldCheck className="h-4 w-4 text-primary" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Official Sources &amp; Fact Verification
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {verifiedCount} verified · {sources.length} total source(s). Working URLs still require checking that the source confirms the article&rsquo;s claim.
            </p>
          </div>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => addBlankSource()}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-accent flex items-center gap-1 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add source
        </button>
      </div>

      {open && (
        <div className="space-y-4 pt-2 border-t text-xs">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] text-muted-foreground font-semibold">
              Quick Official Authorities:
            </span>
            {PRESET_BODIES.map((preset) => (
              <button
                key={preset.org}
                type="button"
                disabled={disabled}
                onClick={() => addBlankSource(preset)}
                className="rounded-full border px-2.5 py-0.5 text-[11px] hover:bg-accent cursor-pointer"
              >
                + {preset.org}
              </button>
            ))}
          </div>

          {sources.map((src, idx) => (
            <fieldset key={src.id} className="rounded-lg border bg-background p-3 space-y-3">
              <legend className="px-1.5 text-[11px] font-bold flex items-center gap-2">
                <span>Source {idx + 1}</span>
                {src.status === "VERIFIED" ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </span>
                ) : src.status === "OUTDATED" ? (
                  <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-800">
                    <AlertTriangle className="h-3 w-3" /> Outdated
                  </span>
                ) : (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                    {src.status === "UNVERIFIED" ? "Unverified" : "Pending Review"}
                  </span>
                )}
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  disabled={disabled}
                  value={src.name}
                  onChange={(e) => updateField(src.id, { name: e.target.value })}
                  placeholder="Source Title (e.g. OJEE 2027 Brochure)"
                  className="rounded border px-2.5 py-1.5"
                />
                <input
                  type="text"
                  disabled={disabled}
                  value={src.organization}
                  onChange={(e) => updateField(src.id, { organization: e.target.value })}
                  placeholder="Organization (UGC, NTA, College)"
                  className="rounded border px-2.5 py-1.5"
                />
                <SelectWithCustom
                  ariaLabel="Source type"
                  disabled={disabled}
                  value={src.sourceType}
                  options={[
                    { value: "Official Notification", label: "Official Notification" },
                    { value: "Examination Information Bulletin", label: "Examination Information Bulletin" },
                    { value: "Official University / College Website", label: "Official University / College Website" },
                    { value: "Statutory Body", label: "Statutory Body (UGC / AICTE / NMC)" },
                    { value: "NIRF / Government Portal", label: "NIRF / Government Portal" },
                    { value: "State Counselling Authority", label: "State Counselling Authority (OJEE / JoSAA / MCC)" },
                  ]}
                  onChange={(val) => updateField(src.id, { sourceType: val })}
                  className="w-full rounded border bg-background px-2 py-1.5"
                  customPlaceholder="Write custom source type..."
                />
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="url"
                  disabled={disabled}
                  value={src.url}
                  onChange={(e) => updateField(src.id, { url: e.target.value })}
                  placeholder="Exact official page or PDF URL (https://...)"
                  className="flex-1 min-w-[220px] rounded border px-2.5 py-1.5"
                />
                <button
                  type="button"
                  disabled={disabled || !src.url.trim() || checkingId === src.id}
                  onClick={() => void verifyUrlAvailability(src)}
                  className="rounded border px-2.5 py-1.5 font-semibold hover:bg-accent flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${checkingId === src.id ? "animate-spin" : ""}`} />
                  Check URL
                </button>
                {src.url && /^https?:\/\//i.test(src.url) && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border px-2 py-1.5 hover:bg-accent"
                    title="Open official URL"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <input
                type="text"
                disabled={disabled}
                value={src.referencedClaim}
                onChange={(e) => updateField(src.id, { referencedClaim: e.target.value })}
                placeholder="Specific claim/fact verified by this source (e.g. BTech tuition fee & counselling round 1 dates)"
                className="w-full rounded border px-2.5 py-1.5"
              />

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <SelectWithCustom
                  ariaLabel="Source verification status"
                  disabled={disabled}
                  value={src.status}
                  options={[
                    { value: "PENDING_REVIEW", label: "Pending Review" },
                    { value: "VERIFIED", label: "Verified" },
                    { value: "UNVERIFIED", label: "Unverified" },
                    { value: "OUTDATED", label: "Outdated" },
                  ]}
                  onChange={(val) => {
                    const nextStatus = val as SourceVerificationStatus;
                    updateField(src.id, {
                      status: nextStatus,
                      ...(nextStatus === "VERIFIED"
                        ? {
                            lastVerifiedDate: new Date().toISOString().slice(0, 10),
                            verifiedBy: src.verifiedBy || defaultVerifierName,
                          }
                        : {}),
                    });
                  }}
                  className="w-full rounded border bg-background px-2 py-1.5 font-semibold"
                  customPlaceholder="Write custom verification status..."
                />
                <input
                  type="date"
                  disabled={disabled}
                  value={src.publishedDate}
                  onChange={(e) => updateField(src.id, { publishedDate: e.target.value })}
                  title="Notice publication date"
                  className="rounded border px-2 py-1.5"
                />
                <input
                  type="text"
                  disabled={disabled}
                  value={src.verifiedBy}
                  onChange={(e) => updateField(src.id, { verifiedBy: e.target.value })}
                  placeholder="Verified by..."
                  className="rounded border px-2 py-1.5"
                />
                <div className="flex items-center justify-end gap-2">
                  <span className="text-[10px] text-muted-foreground">
                    Auto-shown in References
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(sources.filter((s) => s.id !== src.id))}
                    className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                    aria-label="Remove source"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {src.notes && (
                <p className="text-[11px] text-muted-foreground">
                  {src.notes}
                  {src.httpStatus ? ` (HTTP ${src.httpStatus})` : ""}
                </p>
              )}
            </fieldset>
          ))}
        </div>
      )}
    </section>
  );
}
