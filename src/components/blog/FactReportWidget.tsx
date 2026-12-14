"use client";

import { useState } from "react";
import { Flag, CheckCircle2 } from "lucide-react";

export function FactReportWidget({ blogId }: { blogId: string }) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || details.trim().length < 10) return;
    setBusy(true);
    setError("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/v1/blogs/${blogId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ details: details.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit report.");
      setStatusMessage(data.message);
      setDetails("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border bg-muted/20 p-4 text-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground">
          Spotted an outdated fee, exam date, or eligibility detail?
        </span>
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline cursor-pointer"
        >
          <Flag className="h-3.5 w-3.5" />
          <span>Report Incorrect Information</span>
        </button>
      </div>

      {statusMessage && (
        <p role="status" className="text-emerald-700 font-medium flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </p>
      )}

      {open && (
        <form onSubmit={submit} className="space-y-2 pt-2 border-t">
          <textarea
            required
            minLength={10}
            maxLength={1500}
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe which detail looks incorrect and share an official portal link if available..."
            className="w-full rounded-lg border bg-background p-2.5 text-xs"
          />
          {error && <p className="text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border px-3 py-1.5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || details.trim().length < 10}
              className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Sending…" : "Submit Correction"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
