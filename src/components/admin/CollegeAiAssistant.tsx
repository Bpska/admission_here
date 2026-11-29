"use client";

import { useState } from "react";
import { Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";

export function CollegeAiAssistant({ collegeId }: { collegeId: string }) {
  const [task, setTask] = useState<"overview" | "highlights" | "faqs" | "seo" | "missing-report">("missing-report");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState("");

  const runAssist = async () => {
    setBusy(true);
    setError("");
    setPreview(null);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/ai-assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "AI Assistant failed");
      setPreview(json.preview);
    } catch (e: any) {
      setError(e.message || "Error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-purple-200 bg-purple-50/30 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-700" />
            <span>AI Content Assistant (Source-Grounded Preview)</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Generates drafts strictly from verified college records. Never auto-publishes or invents rankings/fees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={task}
            onChange={(e) => setTask(e.target.value as any)}
            className="rounded-xl border bg-background px-3 py-2 text-xs font-semibold"
          >
            <option value="missing-report">Identify Missing Information</option>
            <option value="overview">Draft College Overview</option>
            <option value="highlights">Draft Key Highlights</option>
            <option value="faqs">Draft Verified FAQs</option>
            <option value="seo">Draft SEO Title &amp; Description</option>
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={runAssist}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-4 py-2 text-xs font-bold text-white hover:bg-purple-800 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{busy ? "Analyzing…" : "Generate Preview"}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-700 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}

      {preview && (
        <div className="rounded-xl border bg-background p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="font-bold text-purple-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Preview ({preview.type})
            </span>
            <button type="button" onClick={() => setPreview(null)} className="text-muted-foreground underline cursor-pointer">
              Close
            </button>
          </div>
          <pre className="whitespace-pre-wrap text-[11px] text-foreground/90 max-h-60 overflow-y-auto">
            {JSON.stringify(preview, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
