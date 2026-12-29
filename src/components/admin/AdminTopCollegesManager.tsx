"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
} from "lucide-react";

interface CollegeOption {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  city: string;
  state: string;
  ownershipType: string;
  ratingOverall: number;
  nirfRank: number | null;
  naacGrade: string | null;
  logoUrl: string | null;
}

export function AdminTopCollegesManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allColleges, setAllColleges] = useState<CollegeOption[]>([]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [onlyOdisha, setOnlyOdisha] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/v1/cms/top-colleges", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load colleges");
        if (active) {
          setAllColleges(Array.isArray(data.colleges) ? data.colleges : []);
          setSelectedSlugs(Array.isArray(data.selectedSlugs) ? data.selectedSlugs : []);
          const rawRatings = (data.ratings && typeof data.ratings === "object" ? data.ratings : {}) as Record<string, number>;
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(rawRatings)) {
            if (typeof v === "number" && Number.isFinite(v) && v > 0) {
              mapped[k] = v.toFixed(1);
            }
          }
          setRatings(mapped);
        }
      } catch (err) {
        if (active) {
          setStatusMsg({
            type: "err",
            text: err instanceof Error ? err.message : "Failed to load data.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const collegeBySlug = useMemo(
    () => new Map(allColleges.map((c) => [c.slug, c])),
    [allColleges],
  );

  const selectedColleges = useMemo(
    () =>
      selectedSlugs
        .map((slug) => collegeBySlug.get(slug))
        .filter((c): c is CollegeOption => Boolean(c)),
    [selectedSlugs, collegeBySlug],
  );

  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allColleges.filter((c) => {
      if (selectedSet.has(c.slug)) return false;
      if (onlyOdisha && c.state.toLowerCase() !== "odisha") return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.shortName || "").toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
      );
    });
  }, [allColleges, selectedSet, onlyOdisha, search]);

  const addCollege = (college: CollegeOption) => {
    setStatusMsg(null);
    setSelectedSlugs((prev) => (prev.includes(college.slug) ? prev : [...prev, college.slug]));
    setRatings((prev) => {
      if (prev[college.slug]) return prev;
      const defaultRating = college.ratingOverall > 0 ? college.ratingOverall.toFixed(1) : "4.5";
      return { ...prev, [college.slug]: defaultRating };
    });
  };

  const removeCollege = (slug: string) => {
    setStatusMsg(null);
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug));
  };

  const updateRating = (slug: string, value: string) => {
    setStatusMsg(null);
    setRatings((prev) => ({ ...prev, [slug]: value }));
  };

  const moveCollege = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedSlugs.length) return;
    setStatusMsg(null);
    setSelectedSlugs((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = async (slugsToSave: string[] = selectedSlugs) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const numericRatings: Record<string, number> = {};
      for (const slug of slugsToSave) {
        const parsed = Number(ratings[slug]);
        if (Number.isFinite(parsed) && parsed > 0) {
          numericRatings[slug] = Math.round(Math.min(5, Math.max(0.1, parsed)) * 10) / 10;
        }
      }

      const res = await fetch("/api/v1/cms/top-colleges", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collegeSlugs: slugsToSave, ratings: numericRatings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save.");
      setSelectedSlugs(Array.isArray(data.selectedSlugs) ? data.selectedSlugs : slugsToSave);
      if (data.ratings && typeof data.ratings === "object") {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(data.ratings as Record<string, number>)) {
          if (typeof v === "number" && Number.isFinite(v) && v > 0) mapped[k] = v.toFixed(1);
        }
        setRatings(mapped);
      }
      setStatusMsg({
        type: "ok",
        text: data.message || "Saved successfully!",
      });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading Top Colleges spotlight settings…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a3068] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full mb-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>Homepage Spotlight Control</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Top Colleges &amp; Universities in Odisha
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Choose exactly which colleges appear in the homepage spotlight section and set their display order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || selectedSlugs.length === 0}
            onClick={() => handleSave([])}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Auto Top 6</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(selectedSlugs)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1a3068] hover:bg-[#152754] text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Spotlight Order</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Selected Spotlight Colleges */}
        <section className="rounded-2xl border bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Selected Colleges ({selectedColleges.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                {selectedColleges.length > 0
                  ? "These colleges will display on the homepage in this exact serial order."
                  : "No custom colleges selected yet — homepage currently shows top 6 Odisha colleges automatically."}
              </p>
            </div>
          </div>

          {selectedColleges.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center text-xs text-muted-foreground">
              Click <strong>+ Add</strong> on any college from the right panel to pin it to the homepage spotlight section.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {selectedColleges.map((c, idx) => (
                <li
                  key={c.slug}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1a3068] text-xs font-extrabold text-white">
                    #{idx + 1}
                  </span>

                  <div className="h-10 w-10 shrink-0 rounded-lg border bg-white p-1 flex items-center justify-center overflow-hidden">
                    {c.logoUrl ? (
                      <img src={c.logoUrl} alt={c.name} className="h-full w-full object-contain" />
                    ) : (
                      <Building2 className="w-5 h-5 text-slate-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-900 truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>
                        {c.city}, {c.state}
                      </span>
                    </p>
                  </div>

                  {/* Per-College Star Rating Input */}
                  <div className="flex items-center gap-1 shrink-0 rounded-lg border border-amber-200 bg-amber-50/80 px-2 py-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      aria-label={`Star rating for ${c.name}`}
                      value={ratings[c.slug] ?? (c.ratingOverall > 0 ? c.ratingOverall.toFixed(1) : "")}
                      onChange={(e) => updateRating(c.slug, e.target.value)}
                      placeholder="4.5"
                      className="w-12 bg-transparent text-xs font-bold text-slate-900 focus:outline-none text-center"
                    />
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveCollege(idx, -1)}
                      disabled={idx === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCollege(idx, 1)}
                      disabled={idx === selectedColleges.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCollege(c.slug)}
                      title="Remove from spotlight"
                      className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Search & Add Published Colleges */}
        <section className="rounded-2xl border bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">Add Colleges</h2>
              <p className="text-xs text-muted-foreground">
                Search published colleges from your database and add them.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyOdisha}
                onChange={(e) => setOnlyOdisha(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Odisha only</span>
            </label>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college name, city, or slug…"
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#1a3068]"
            />
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 border rounded-xl">
            {filteredOptions.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No matching published colleges found.
              </p>
            ) : (
              filteredOptions.slice(0, 80).map((c) => (
                <div
                  key={c.slug}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-slate-900 truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {c.city}, {c.state}
                      {c.nirfRank ? ` · NIRF #${c.nirfRank}` : ""}
                      {c.naacGrade ? ` · NAAC ${c.naacGrade}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addCollege(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-[#1a3068] text-[#1a3068] hover:text-white border border-blue-200 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
