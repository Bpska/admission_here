"use client";

import { useEffect, useMemo, useState } from "react";
import { FieldIssueBanner } from "./FieldIssueBanner";
import { createClientId } from "@/lib/client-id";
import {
  Search,
  Sparkles,
  Copy,
  Download,
  Upload,
  Plus,
  Trash2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";
import {
  KEYWORD_CATEGORIES,
  type ContentStrategyData,
  type KeywordCategoryKey,
  type KeywordItem,
  type KeywordPriority,
  type KeywordResearchLibrary,
  type SeoCheckResult,
} from "@/lib/blog-seo/types";
import { analyzeBlogContent } from "@/lib/blog-readability";

interface Props {
  title: string;
  metaTitle: string;
  metaDescription: string;
  contentMdx: string;
  strategy: ContentStrategyData;
  library: KeywordResearchLibrary;
  onChange: (next: KeywordResearchLibrary) => void;
  disabled?: boolean;
  activeIssue?: SeoCheckResult | null;
  forceOpenSignal?: number;
  onDismissIssue?: () => void;
}

const PRIORITY_LABELS: Record<KeywordPriority, string> = {
  P1_PRIMARY: "Priority 1 — Primary Target",
  P2_SUPPORTING: "Priority 2 — Supporting",
  P3_FUTURE: "Priority 3 — Future Content",
};

export function KeywordResearchPanel({
  title,
  metaTitle,
  metaDescription,
  contentMdx,
  strategy,
  library,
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
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [catFilter, setCatFilter] = useState<string>("ALL");
  const [prioFilter, setPrioFilter] = useState<string>("ALL");
  const [intentFilter, setIntentFilter] = useState<string>("ALL");
  const [newKw, setNewKw] = useState("");
  const [newCat, setNewCat] = useState<KeywordCategoryKey>("SECONDARY");
  const [newPrio, setNewPrio] = useState<KeywordPriority>("P2_SUPPORTING");
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");

  const effectiveTopic = strategy.mainTopic.trim() || title.trim();

  const coverage = useMemo(() => {
    const analysis = analyzeBlogContent(contentMdx);
    const hay = ` ${`${title} ${metaTitle} ${metaDescription} ${analysis.headings.map((h) => h.text).join(" ")} ${analysis.text}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
    const coveredIds = new Set<string>();
    for (const item of library.items) {
      const p = item.keyword.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      if (p && hay.includes(` ${p} `)) coveredIds.add(item.id);
    }
    const selected = library.items.filter((i) => i.selected);
    const coveredSelected = selected.filter((i) => coveredIds.has(i.id));
    return {
      coveredIds,
      selectedCount: selected.length,
      coveredCount: coveredSelected.length,
      percent: selected.length
        ? Math.round((coveredSelected.length / selected.length) * 100)
        : 0,
    };
  }, [contentMdx, library.items, metaDescription, metaTitle, title]);

  const uniqueCount = useMemo(
    () => new Set(library.items.map((i) => i.keyword.trim().toLowerCase())).size,
    [library.items],
  );

  const duplicateCount = library.items.length - uniqueCount;

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return library.items.filter((item) => {
      if (catFilter !== "ALL" && item.category !== catFilter) return false;
      if (prioFilter !== "ALL" && item.priority !== prioFilter) return false;
      if (intentFilter !== "ALL" && item.intent !== intentFilter) return false;
      if (q && !item.keyword.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catFilter, intentFilter, library.items, prioFilter, searchTerm]);

  async function handleResearchAll() {
    if (effectiveTopic.length < 2 || busy) return;
    setBusy(true);
    setNotice("");
    setOpen(true);
    try {
      const res = await fetch("/api/v1/cms/blogs/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "research",
          topic: effectiveTopic,
          primaryKeyword: strategy.primaryFocusKeyword,
          targetAudience: strategy.targetAudiences.join(", "),
          targetLocation: strategy.customLocation || strategy.targetLocations.join(", "),
          academicYear: strategy.isEvergreen ? "" : strategy.academicYear,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Keyword research failed.");
      onChange({
        ...library,
        mainTopic: effectiveTopic,
        lastResearchedAt: new Date().toISOString(),
        items: data.items,
      });
      setNotice(data.notice || `Generated ${data.items.length} unique English keywords.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to research keywords.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateCategory(category: KeywordCategoryKey) {
    if (effectiveTopic.length < 2 || busy) return;
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/v1/cms/blogs/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "regenerateCategory",
          category,
          topic: effectiveTopic,
          primaryKeyword: strategy.primaryFocusKeyword,
          targetAudience: strategy.targetAudiences.join(", "),
          targetLocation: strategy.customLocation || strategy.targetLocations.join(", "),
          academicYear: strategy.isEvergreen ? "" : strategy.academicYear,
          existingKeywords: library.items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to regenerate category.");
      const remaining = library.items.filter((i) => i.category !== category);
      onChange({
        ...library,
        lastResearchedAt: new Date().toISOString(),
        items: [...remaining, ...data.items],
      });
      setNotice(`Regenerated ${data.items.length} keywords for ${category}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to regenerate category.");
    } finally {
      setBusy(false);
    }
  }

  function addCustomKeyword() {
    const trimmed = newKw.trim();
    if (!trimmed) return;
    const exists = library.items.some(
      (i) => i.keyword.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setNotice("Duplicate keyword skipped — already in the research list.");
      return;
    }
    const item: KeywordItem = {
      id: createClientId(),
      keyword: trimmed,
      category: newCat,
      intent: strategy.primaryIntent || "Informational",
      priority: newPrio,
      volumeLabel: "Data unavailable",
      difficultyLabel: "Data unavailable",
      competitionLabel: "Data unavailable",
      trendLabel: "Data unavailable",
      geography: strategy.targetLocations[0] || "India",
      source: "Added manually by editor",
      lastResearchedAt: new Date().toISOString(),
      selected: true,
    };
    onChange({ ...library, items: [item, ...library.items] });
    setNewKw("");
    setNotice("Custom keyword added.");
  }

  async function handleImport() {
    if (!importText.trim()) return;
    const res = await fetch("/api/v1/cms/blogs/keywords", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "importCsv",
        text: importText,
        defaultGeography: strategy.targetLocations[0] || "India",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      const existingSet = new Set(library.items.map((i) => i.keyword.toLowerCase()));
      const fresh = (data.items as KeywordItem[]).filter(
        (i) => !existingSet.has(i.keyword.toLowerCase()),
      );
      onChange({ ...library, items: [...fresh, ...library.items] });
      setImportText("");
      setShowImport(false);
      setNotice(`Imported ${fresh.length} unique keyword(s).`);
    }
  }

  async function handleExportCsv() {
    const res = await fetch("/api/v1/cms/blogs/keywords", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "exportCsv", items: library.items }),
    });
    const data = await res.json();
    if (res.ok && data.csv) {
      const blob = new Blob([data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `seo-keywords-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  async function copyList(onlySelected: boolean) {
    const list = (onlySelected ? library.items.filter((i) => i.selected) : library.items).map(
      (i) => i.keyword,
    );
    await navigator.clipboard.writeText(list.join(", "));
    setNotice(`Copied ${list.length} keyword(s) to clipboard.`);
  }

  function removeDuplicates() {
    const seen = new Set<string>();
    const deduped: KeywordItem[] = [];
    for (const item of library.items) {
      const norm = item.keyword.trim().toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      deduped.push(item);
    }
    onChange({ ...library, items: deduped });
    setNotice(`Cleaned list to ${deduped.length} unique keywords.`);
  }

  const isHighlighted = activeIssue?.fieldTarget === "keywords";

  return (
    <section id="field-keywords" className="rounded-xl border bg-card p-5 space-y-4">
      {isHighlighted && (
        <FieldIssueBanner issue={activeIssue} onDismiss={onDismissIssue} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Search className="h-4 w-4 text-primary" />
            <span>SEO Keyword Research</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">
              {uniqueCount} unique
            </span>
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Internal editorial keyword research library (not stuffed into HTML meta tags).{" "}
            {coverage.selectedCount > 0 && (
              <strong className="text-foreground">
                Coverage: {coverage.coveredCount}/{coverage.selectedCount} selected ({coverage.percent}%)
              </strong>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || busy || effectiveTopic.length < 2}
            onClick={() => void handleResearchAll()}
            className="rounded-lg bg-[#1a3068] hover:bg-[#142552] text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{busy ? "Researching…" : "Research SEO Keywords"}</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            aria-label="Toggle keyword research library"
            className="rounded-lg border p-1.5 text-muted-foreground hover:bg-accent cursor-pointer"
          >
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-lg border bg-blue-50/70 px-3 py-2 text-[11px] text-blue-900 flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>{notice}</span>
        </p>
      )}

      {open && (
        <div className="space-y-4 pt-2 border-t text-xs">
          {/* Toolbar: Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search researched keywords..."
              className="rounded-lg border bg-background px-2.5 py-1.5"
            />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border bg-background px-2 py-1.5"
            >
              <option value="ALL">All 12 Categories ({library.items.length})</option>
              {KEYWORD_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} ({library.items.filter((i) => i.category === c.key).length})
                </option>
              ))}
            </select>
            <select
              value={prioFilter}
              onChange={(e) => setPrioFilter(e.target.value)}
              className="rounded-lg border bg-background px-2 py-1.5"
            >
              <option value="ALL">All Priorities</option>
              <option value="P1_PRIMARY">Priority 1 — Primary</option>
              <option value="P2_SUPPORTING">Priority 2 — Supporting</option>
              <option value="P3_FUTURE">Priority 3 — Future</option>
            </select>
            <select
              value={intentFilter}
              onChange={(e) => setIntentFilter(e.target.value)}
              className="rounded-lg border bg-background px-2 py-1.5"
            >
              <option value="ALL">All Intents</option>
              {Array.from(new Set(library.items.map((i) => i.intent))).map((intent) => (
                <option key={intent} value={intent}>
                  {intent}
                </option>
              ))}
            </select>
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void copyList(true)}
              className="rounded-md border px-2.5 py-1 hover:bg-accent flex items-center gap-1 cursor-pointer"
            >
              <Copy className="h-3 w-3" /> Copy selected
            </button>
            <button
              type="button"
              onClick={() => void copyList(false)}
              className="rounded-md border px-2.5 py-1 hover:bg-accent flex items-center gap-1 cursor-pointer"
            >
              <Copy className="h-3 w-3" /> Copy all
            </button>
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              disabled={!library.items.length}
              className="rounded-md border px-2.5 py-1 hover:bg-accent flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Download className="h-3 w-3" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShowImport((p) => !p)}
              className="rounded-md border px-2.5 py-1 hover:bg-accent flex items-center gap-1 cursor-pointer"
            >
              <Upload className="h-3 w-3" /> Import CSV/Text
            </button>
            {catFilter !== "ALL" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRegenerateCategory(catFilter as KeywordCategoryKey)}
                className="rounded-md border border-primary/40 bg-primary/5 px-2.5 py-1 text-primary font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" /> Regenerate {catFilter}
              </button>
            )}
            {duplicateCount > 0 && (
              <button
                type="button"
                onClick={removeDuplicates}
                className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-800 font-semibold cursor-pointer"
              >
                Remove {duplicateCount} duplicate(s)
              </button>
            )}
          </div>

          {showImport && (
            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Paste one keyword per line, or CSV rows (keyword,category,priority,intent)"
                className="w-full rounded-lg border bg-background p-2 text-xs"
              />
              <button
                type="button"
                onClick={() => void handleImport()}
                className="rounded-lg bg-primary px-3 py-1.5 text-white font-semibold cursor-pointer"
              >
                Import Keywords
              </button>
            </div>
          )}

          {/* Add Custom Keyword */}
          <div className="flex flex-wrap gap-2 items-center rounded-lg border bg-muted/20 p-2.5">
            <input
              type="text"
              value={newKw}
              onChange={(e) => setNewKw(e.target.value)}
              placeholder="Add custom keyword..."
              className="flex-1 min-w-[160px] rounded-md border bg-background px-2.5 py-1.5"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as KeywordCategoryKey)}
              className="rounded-md border bg-background px-2 py-1.5"
            >
              {KEYWORD_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={newPrio}
              onChange={(e) => setNewPrio(e.target.value as KeywordPriority)}
              className="rounded-md border bg-background px-2 py-1.5"
            >
              <option value="P1_PRIMARY">P1 Primary</option>
              <option value="P2_SUPPORTING">P2 Supporting</option>
              <option value="P3_FUTURE">P3 Future</option>
            </select>
            <button
              type="button"
              onClick={addCustomKeyword}
              className="rounded-md bg-primary px-2.5 py-1.5 text-white font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          {/* Keyword Table */}
          <div className="max-h-96 overflow-y-auto rounded-lg border">
            <table className="w-full text-left text-[11px]">
              <thead className="sticky top-0 bg-muted/90 backdrop-blur border-b">
                <tr>
                  <th className="p-2">Use</th>
                  <th className="p-2">Keyword</th>
                  <th className="p-2">Category</th>
                  <th className="p-2">Priority</th>
                  <th className="p-2">Intent</th>
                  <th className="p-2">Metrics / Source</th>
                  <th className="p-2">In Article</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredItems.slice(0, 150).map((item) => (
                  <tr key={item.id} className="hover:bg-muted/20">
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={(e) =>
                          onChange({
                            ...library,
                            items: library.items.map((k) =>
                              k.id === item.id ? { ...k, selected: e.target.checked } : k,
                            ),
                          })
                        }
                      />
                    </td>
                    <td className="p-2 min-w-[180px]">
                      <input
                        type="text"
                        value={item.keyword}
                        onChange={(e) =>
                          onChange({
                            ...library,
                            items: library.items.map((k) =>
                              k.id === item.id ? { ...k, keyword: e.target.value } : k,
                            ),
                          })
                        }
                        className="w-full bg-transparent border-b border-transparent focus:border-primary outline-hidden font-medium"
                      />
                    </td>
                    <td className="p-2 whitespace-nowrap">{item.category}</td>
                    <td className="p-2">
                      <select
                        value={item.priority}
                        onChange={(e) =>
                          onChange({
                            ...library,
                            items: library.items.map((k) =>
                              k.id === item.id
                                ? { ...k, priority: e.target.value as KeywordPriority }
                                : k,
                            ),
                          })
                        }
                        className="rounded border bg-background px-1 py-0.5 text-[10px]"
                      >
                        <option value="P1_PRIMARY">P1 Primary</option>
                        <option value="P2_SUPPORTING">P2 Supporting</option>
                        <option value="P3_FUTURE">P3 Future</option>
                      </select>
                    </td>
                    <td className="p-2">{item.intent}</td>
                    <td className="p-2 text-muted-foreground">
                      <span>{item.volumeLabel}</span> · <span>{item.source}</span>
                    </td>
                    <td className="p-2">
                      {coverage.coveredIds.has(item.id) ? (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800 font-semibold">
                          Covered
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-2">
                      <button
                        type="button"
                        aria-label={`Delete ${item.keyword}`}
                        onClick={() =>
                          onChange({
                            ...library,
                            items: library.items.filter((k) => k.id !== item.id),
                          })
                        }
                        className="text-red-600 hover:text-red-800 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!filteredItems.length && (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-muted-foreground">
                      Click <strong>Research SEO Keywords</strong> above to generate 300+ organized English keyword ideas for your topic.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {filteredItems.length > 150 && (
              <p className="p-2 text-center text-[11px] text-muted-foreground bg-muted/20">
                Showing first 150 of {filteredItems.length} matching keywords. Use search or category filter to view specific slices.
              </p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-muted-foreground mb-1">
              Keyword Research Notes &amp; Placement Strategy
            </label>
            <textarea
              rows={2}
              disabled={disabled}
              value={library.notes}
              onChange={(e) => onChange({ ...library, notes: e.target.value })}
              placeholder="Document which keywords belong in H2 headings, comparison tables, FAQs, and P3 future articles."
              className="w-full rounded-lg border bg-background p-2 text-xs"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Tip: Use Priority 1 in Title/H2s/Intro ({PRIORITY_LABELS.P1_PRIMARY}), Priority 2 naturally in subheadings/FAQs, and save Priority 3 for separate cluster articles.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
