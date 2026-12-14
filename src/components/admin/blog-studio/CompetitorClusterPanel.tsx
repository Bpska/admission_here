"use client";

import { useEffect, useState } from "react";
import { Layers, BarChart3, Plus, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import type { CompetitorGapData } from "@/lib/blog-seo/types";
import { SelectWithCustom } from "./SelectWithCustom";

interface ClusterSummary {
  id: string;
  name: string;
  mainTopic: string;
  blogs: { id: string; title: string; slug: string; status: string; clusterRole: string | null }[];
}

interface Props {
  topic: string;
  clusterId: string | null;
  clusterRole: string;
  competitorGap: CompetitorGapData;
  onClusterChange: (clusterId: string | null, clusterRole: string) => void;
  onCompetitorGapChange: (next: CompetitorGapData) => void;
  disabled?: boolean;
}

export function CompetitorClusterPanel({
  topic,
  clusterId,
  clusterRole,
  competitorGap,
  onClusterChange,
  onCompetitorGapChange,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [clusters, setClusters] = useState<ClusterSummary[]>([]);
  const [newClusterName, setNewClusterName] = useState("");
  const [urlsText, setUrlsText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/v1/cms/blogs/clusters")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.clusters) setClusters(data.clusters);
      })
      .catch(() => {});
  }, [open]);

  async function createCluster() {
    if (!newClusterName.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/clusters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClusterName.trim(),
          mainTopic: topic.trim() || newClusterName.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.cluster) {
        setClusters((prev) => [{ ...data.cluster, blogs: [] }, ...prev]);
        onClusterChange(data.cluster.id, clusterRole || "SUPPORTING");
        setNewClusterName("");
      }
    } finally {
      setBusy(false);
    }
  }

  async function inspectCompetitors() {
    const urls = urlsText
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 5);
    if (!urls.length || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/verify-source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyzeCompetitors",
          topic: topic.trim() || "Educational Admission Guide",
          urls,
        }),
      });
      const data = await res.json();
      if (res.ok && data.gap) onCompetitorGapChange(data.gap);
    } finally {
      setBusy(false);
    }
  }

  const selectedCluster = clusters.find((c) => c.id === clusterId);

  return (
    <section className="rounded-xl border bg-card p-5 space-y-4">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Competitor Gap Analysis &amp; Topic Cluster Authority
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Organize pillar/supporting article clusters and inspect competing educational pages safely.
            </p>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="space-y-5 pt-2 border-t text-xs">
          {/* Topic Clusters */}
          <div className="space-y-3">
            <h3 className="font-bold flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" /> Topic Cluster Assignment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                disabled={disabled}
                value={clusterId || ""}
                onChange={(e) => onClusterChange(e.target.value || null, clusterRole || "SUPPORTING")}
                className="rounded-lg border bg-background px-2.5 py-2"
              >
                <option value="">No Topic Cluster Selected</option>
                {clusters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.blogs.length} articles)
                  </option>
                ))}
              </select>
              <SelectWithCustom
                ariaLabel="Topic cluster role"
                disabled={disabled || !clusterId}
                value={clusterRole || "SUPPORTING"}
                options={[
                  { value: "PILLAR", label: "Pillar Article (Hub)" },
                  { value: "SUPPORTING", label: "Supporting Article (Spoke)" },
                ]}
                onChange={(val) => onClusterChange(clusterId, val)}
                className="w-full rounded-lg border bg-background px-2.5 py-2 disabled:opacity-50"
                customPlaceholder="Write custom cluster role..."
                maxLength={30}
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newClusterName}
                onChange={(e) => setNewClusterName(e.target.value)}
                placeholder="Create new cluster (e.g. Odisha Engineering Admissions)"
                className="flex-1 rounded-lg border bg-background px-2.5 py-1.5"
              />
              <button
                type="button"
                disabled={busy || !newClusterName.trim()}
                onClick={() => void createCluster()}
                className="rounded-lg border px-3 py-1.5 font-semibold hover:bg-accent flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> New Cluster
              </button>
            </div>

            {selectedCluster && selectedCluster.blogs.length > 0 && (
              <div className="rounded-lg border bg-muted/20 p-2.5 space-y-1">
                <p className="font-semibold text-[11px]">
                  Articles in &ldquo;{selectedCluster.name}&rdquo;:
                </p>
                {selectedCluster.blogs.map((b) => (
                  <p key={b.id} className="text-[11px] text-muted-foreground">
                    • <strong>{b.clusterRole || "SUPPORTING"}</strong>: {b.title} ({b.status})
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Competitor & Content Gap */}
          <div className="space-y-3 pt-3 border-t">
            <h3 className="font-bold flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-primary" /> Competitor &amp; Content Gap Analysis
            </h3>
            <p className="text-[11px] text-muted-foreground">{competitorGap.statusMessage}</p>
            <textarea
              rows={2}
              value={urlsText}
              onChange={(e) => setUrlsText(e.target.value)}
              placeholder="Paste up to 5 public educational competitor article URLs (one per line) to extract headings & topic gaps..."
              className="w-full rounded-lg border bg-background p-2"
            />
            <button
              type="button"
              disabled={busy || !urlsText.trim()}
              onClick={() => void inspectCompetitors()}
              className="rounded-lg bg-[#1a3068] text-white px-3 py-1.5 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
              <span>Analyze Competitor Headings &amp; Gaps</span>
            </button>

            {competitorGap.competitors.length > 0 && (
              <div className="space-y-2">
                {competitorGap.competitors.map((comp) => (
                  <div key={comp.url} className="rounded-lg border bg-background p-2.5 space-y-1">
                    <p className="font-bold text-foreground">{comp.title}</p>
                    <p className="text-[11px] text-muted-foreground break-all">{comp.url}</p>
                    <p className="text-[11px]">
                      <strong>Topics observed:</strong> {comp.mainTopics.slice(0, 8).join(" · ") || "None extracted"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block font-semibold text-muted-foreground mb-1">
                Editorial Opportunity &amp; Differentiation Notes
              </label>
              <textarea
                rows={2}
                value={competitorGap.notes}
                onChange={(e) =>
                  onCompetitorGapChange({ ...competitorGap, notes: e.target.value })
                }
                placeholder="How Admission Here adds better value (e.g. Odisha-specific quota rules, verified tuition vs hostel separation)..."
                className="w-full rounded-lg border bg-background p-2"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
