"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Clock,
  Eye,
  EyeOff,
  Images,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

export interface AdminHeroSlideItem {
  id: string;
  sortOrder: number;
  title: string | null;
  mimeType: string;
  size: number;
  isActive: boolean;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface HeroPopularCollegeOption {
  slug: string;
  name: string;
  shortName: string | null;
  city: string;
  state: string;
}

export interface HeroPopularCollegeEntry {
  slug: string;
  label: string;
}

interface AdminHeroSliderManagerProps {
  initialSlides: AdminHeroSlideItem[];
  initialIntervalSeconds: number;
  maxActiveSlides: number;
  initialPopularColleges?: HeroPopularCollegeEntry[];
  publishedColleges?: HeroPopularCollegeOption[];
}

export function AdminHeroSliderManager({
  initialSlides,
  initialIntervalSeconds,
  maxActiveSlides,
  initialPopularColleges = [],
  publishedColleges = [],
}: AdminHeroSliderManagerProps) {
  const router = useRouter();
  const [slides, setSlides] = useState<AdminHeroSlideItem[]>(initialSlides);
  const [intervalSeconds, setIntervalSeconds] = useState<number>(initialIntervalSeconds);
  const [savingInterval, setSavingInterval] = useState(false);

  // Hero Popular Colleges state
  const [popularColleges, setPopularColleges] = useState<HeroPopularCollegeEntry[]>(
    initialPopularColleges,
  );
  const [selectedCollegeSlug, setSelectedCollegeSlug] = useState("");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [savingPopular, setSavingPopular] = useState(false);

  // Upload form
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [sortOrder, setSortOrder] = useState<string>("");
  const [isActiveOnUpload, setIsActiveOnUpload] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Live preview state
  const activeSlides = useMemo(
    () =>
      [...slides]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, maxActiveSlides),
    [slides, maxActiveSlides],
  );
  const [previewIdx, setPreviewIdx] = useState(0);

  useEffect(() => {
    setPreviewIdx(0);
  }, [activeSlides.length]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % activeSlides.length);
    }, Math.max(2, intervalSeconds) * 1000);
    return () => clearInterval(timer);
  }, [activeSlides.length, intervalSeconds]);

  const reloadSlides = async () => {
    const res = await fetch("/api/v1/cms/hero-slides", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSlides(data.slides || []);
      if (typeof data.intervalSeconds === "number") {
        setIntervalSeconds(data.intervalSeconds);
      }
      if (Array.isArray(data.popularColleges)) {
        setPopularColleges(data.popularColleges);
      }
    }
    router.refresh();
  };

  const filteredCollegeOptions = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    const added = new Set(popularColleges.map((c) => c.slug));
    return publishedColleges.filter((c) => {
      if (added.has(c.slug)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.shortName || "").toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });
  }, [publishedColleges, popularColleges, collegeSearch]);

  const handleAddPopularCollege = () => {
    if (!selectedCollegeSlug || popularColleges.length >= 10) return;
    const found = publishedColleges.find((c) => c.slug === selectedCollegeSlug);
    if (!found) return;
    setPopularColleges((prev) => [
      ...prev,
      { slug: found.slug, label: found.shortName || found.name },
    ]);
    setSelectedCollegeSlug("");
  };

  const handleMovePopular = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= popularColleges.length) return;
    const copy = [...popularColleges];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setPopularColleges(copy);
  };

  const handleSavePopularColleges = async () => {
    setSavingPopular(true);
    setError(null);
    setNotice(null);
    try {
      const cleaned = popularColleges
        .map((c) => ({ slug: c.slug.trim(), label: c.label.trim() }))
        .filter((c) => c.slug && c.label);
      const res = await fetch("/api/v1/cms/hero-slides", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ popularColleges: cleaned }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save popular colleges.");
      setPopularColleges(cleaned);
      setNotice(
        cleaned.length > 0
          ? `Saved ${cleaned.length} popular college link(s) for the homepage hero.`
          : "Cleared custom popular colleges; homepage will display default top colleges from DB.",
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save popular colleges.");
    } finally {
      setSavingPopular(false);
    }
  };

  const handleSaveInterval = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInterval(true);
    setError(null);
    setNotice(null);
    try {
      const clamped = Math.min(30, Math.max(2, Math.round(Number(intervalSeconds) || 5)));
      const res = await fetch("/api/v1/cms/hero-slides", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intervalSeconds: clamped }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save interval.");
      setIntervalSeconds(clamped);
      setNotice(`Slide interval updated to ${clamped} seconds.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save interval.");
    } finally {
      setSavingInterval(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select an image file first.");
      return;
    }
    setUploading(true);
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      if (title.trim()) form.append("title", title.trim());
      if (sortOrder.trim()) form.append("sortOrder", sortOrder.trim());
      form.append("isActive", String(isActiveOnUpload));

      const res = await fetch("/api/v1/cms/hero-slides", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to upload slide.");

      setFile(null);
      setTitle("");
      setSortOrder("");
      const input = document.getElementById("hero-slide-file-input") as HTMLInputElement | null;
      if (input) input.value = "";
      setNotice("Hero background slide uploaded successfully.");
      await reloadSlides();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload slide.");
    } finally {
      setUploading(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    setError(null);
    setNotice(null);

    const reordered = [...slides];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const orders = reordered.map((item, idx) => ({ id: item.id, sortOrder: idx + 1 }));
    setSlides(reordered.map((item, idx) => ({ ...item, sortOrder: idx + 1 })));
    setBusyId(moved.id);

    try {
      const res = await fetch("/api/v1/cms/hero-slides", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Failed to reorder slides.");
      }
      setNotice("Slide flow order updated.");
      await reloadSlides();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder slides.");
      await reloadSlides();
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateSlide = async (
    id: string,
    patch: { title?: string | null; sortOrder?: number; isActive?: boolean },
  ) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/cms/hero-slides/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update slide.");
      setNotice("Slide updated.");
      await reloadSlides();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update slide.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, slideTitle: string | null) => {
    if (!confirm(`Delete hero slide${slideTitle ? ` "${slideTitle}"` : ""}?`)) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/cms/hero-slides/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete slide.");
      setNotice("Slide deleted.");
      await reloadSlides();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete slide.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-800 font-medium">
          {notice}
        </div>
      )}

      {/* Top Grid: Timing Control + Upload New Slide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Slide Interval & Live Preview */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSaveInterval} className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1a3068]" />
                <h2 className="font-bold text-sm text-foreground">Sliding Time Interval &amp; Status</h2>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1a3068] border border-blue-200">
                {activeSlides.length} / {maxActiveSlides} Active
              </span>
            </div>

            <div className="space-y-2">
              <label htmlFor="slide-interval-input" className="block text-xs font-semibold text-muted-foreground">
                Seconds per slide (2 – 30 seconds)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="slide-interval-input"
                  type="number"
                  min={2}
                  max={30}
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                  className="w-28 rounded-xl border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="submit"
                  disabled={savingInterval}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] hover:bg-[#152754] text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingInterval ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Save Interval</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[3, 5, 7, 10].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setIntervalSeconds(sec)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      intervalSeconds === sec
                        ? "bg-[#1a3068] text-white border-[#1a3068]"
                        : "bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Mini Live Hero Preview */}
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-foreground">Live Background Preview</h3>
              <span className="text-[11px] text-muted-foreground">
                {activeSlides.length > 0 ? `Slide ${previewIdx + 1} of ${activeSlides.length}` : "No active slides"}
              </span>
            </div>
            <div className="relative h-44 rounded-xl overflow-hidden border bg-gradient-to-br from-slate-900 via-[#13295c] to-slate-950 flex items-center justify-center">
              {activeSlides.map((s, idx) => (
                <img
                  key={s.id}
                  src={s.imageUrl}
                  alt={s.title || `Slide ${idx + 1}`}
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
                    idx === previewIdx ? "opacity-100 scale-100" : "opacity-0 scale-105"
                  }`}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/50" />
              <div className="relative z-10 text-center px-4 space-y-1.5">
                <p className="text-xs font-extrabold text-white drop-shadow">
                  Compare Colleges, Check Official Cutoffs
                </p>
                <p className="text-[10px] text-slate-200">
                  {activeSlides[previewIdx]?.title ||
                    (activeSlides.length > 0 ? `Active Slide #${activeSlides[previewIdx]?.sortOrder}` : "Upload images to preview hero background")}
                </p>
              </div>
              {activeSlides.length > 1 && (
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
                  {activeSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      aria-label={`Preview slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === previewIdx ? "w-5 bg-white" : "w-1.5 bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upload New Image Form */}
        <form onSubmit={handleUpload} className="lg:col-span-7 bg-card border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <Upload className="w-4 h-4 text-[#1a3068]" />
            <h2 className="font-bold text-sm text-foreground">Upload Hero Background Image</h2>
          </div>

          <p className="text-xs text-muted-foreground">
            Upload up to <strong>{maxActiveSlides} active</strong> landscape images (JPEG, PNG, WebP, or GIF, max 5 MB each). Recommended size: 1920×1080 or wider.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="hero-slide-file-input" className="block text-xs font-semibold text-foreground mb-1.5">
                Choose Image File *
              </label>
              <input
                id="hero-slide-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border bg-background px-3 py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#1a3068] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white cursor-pointer"
              />
            </div>

            <div>
              <label htmlFor="hero-slide-title" className="block text-xs font-semibold text-foreground mb-1.5">
                Slide Label / Caption (Optional)
              </label>
              <input
                id="hero-slide-title"
                type="text"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Engineering Campus Courtyard"
                className="w-full rounded-xl border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label htmlFor="hero-slide-order" className="block text-xs font-semibold text-foreground mb-1.5">
                Slide Number / Position (1–99)
              </label>
              <input
                id="hero-slide-order"
                type="number"
                min={1}
                max={99}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder={`Auto (next: ${(slides[slides.length - 1]?.sortOrder ?? 0) + 1})`}
                className="w-full rounded-xl border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={isActiveOnUpload}
              onChange={(e) => setIsActiveOnUpload(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Show immediately on homepage hero (max {maxActiveSlides} active)</span>
          </label>

          <div className="pt-2">
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C41E1E] hover:bg-[#a81919] text-white px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>{uploading ? "Uploading…" : "Upload Slide Image"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Controlled Slide Numbering & Flow Order List */}
      <div className="bg-card border rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b bg-muted/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Images className="w-4 h-4 text-[#1a3068]" />
            <h2 className="font-bold text-sm text-foreground">
              Hero Background Slides &amp; Flow Order ({slides.length})
            </h2>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Slides play in ascending order (#1, #2, #3...) for up to {maxActiveSlides} active images.
          </span>
        </div>

        {slides.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No hero background images uploaded yet. Upload your first image above to start the homepage background slider.
          </div>
        ) : (
          <div className="divide-y">
            {slides.map((slide, idx) => (
              <SlideRow
                key={slide.id}
                slide={slide}
                index={idx}
                total={slides.length}
                busy={busyId === slide.id}
                onMove={handleMove}
                onUpdate={handleUpdateSlide}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Hero Popular Colleges Manager */}
      <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1a3068]" />
            <div>
              <h2 className="font-bold text-sm text-foreground">
                Homepage Hero &ldquo;Popular Colleges&rdquo; Pills
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Choose up to 10 colleges to display in the transparent Popular bar on the hero page. Leave empty to fall back to top ranked colleges.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={savingPopular}
            onClick={() => void handleSavePopularColleges()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] hover:bg-[#152754] text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {savingPopular ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Popular Colleges</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
          <input
            type="text"
            value={collegeSearch}
            onChange={(e) => setCollegeSearch(e.target.value)}
            placeholder="Filter published colleges by name or city..."
            className="md:col-span-4 rounded-xl border bg-background px-3 py-2"
          />
          <select
            aria-label="Choose published college to feature"
            value={selectedCollegeSlug}
            onChange={(e) => setSelectedCollegeSlug(e.target.value)}
            className="md:col-span-6 rounded-xl border bg-background px-3 py-2"
          >
            <option value="">
              {filteredCollegeOptions.length > 0
                ? "Select a college from database..."
                : "No additional published colleges available"}
            </option>
            {filteredCollegeOptions.slice(0, 80).map((col) => (
              <option key={col.slug} value={col.slug}>
                {col.name} ({col.city}, {col.state})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedCollegeSlug || popularColleges.length >= 10}
            onClick={handleAddPopularCollege}
            className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-[#1a3068] bg-[#1a3068]/5 hover:bg-[#1a3068]/10 text-[#1a3068] font-bold px-3 py-2 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {popularColleges.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            No custom popular colleges selected. The hero section currently displays the top published colleges from the directory.
          </p>
        ) : (
          <div className="divide-y rounded-xl border bg-background">
            {popularColleges.map((item, idx) => (
              <div key={item.slug} className="p-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="w-6 h-6 rounded-md bg-muted font-bold text-[11px] flex items-center justify-center">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={item.label}
                  onChange={(e) =>
                    setPopularColleges((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, label: e.target.value } : row,
                      ),
                    )
                  }
                  placeholder="Chip display label"
                  className="flex-1 min-w-[160px] rounded-lg border px-2.5 py-1.5 font-semibold"
                />
                <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[200px]">
                  /college/{item.slug}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMovePopular(idx, -1)}
                    aria-label="Move up"
                    className="p-1.5 rounded border hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === popularColleges.length - 1}
                    onClick={() => handleMovePopular(idx, 1)}
                    aria-label="Move down"
                    className="p-1.5 rounded border hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPopularColleges((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove college"
                    className="p-1.5 rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SlideRow({
  slide,
  index,
  total,
  busy,
  onMove,
  onUpdate,
  onDelete,
}: {
  slide: AdminHeroSlideItem;
  index: number;
  total: number;
  busy: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
  onUpdate: (id: string, patch: { title?: string | null; sortOrder?: number; isActive?: boolean }) => void;
  onDelete: (id: string, title: string | null) => void;
}) {
  const [orderDraft, setOrderDraft] = useState(String(slide.sortOrder));
  const [titleDraft, setTitleDraft] = useState(slide.title || "");

  useEffect(() => {
    setOrderDraft(String(slide.sortOrder));
    setTitleDraft(slide.title || "");
  }, [slide.sortOrder, slide.title]);

  const dirty = Number(orderDraft) !== slide.sortOrder || titleDraft.trim() !== (slide.title || "");

  return (
    <div className="p-4 flex flex-col md:flex-row md:items-center gap-4">
      {/* Number Badge & Reorder */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-9 h-9 rounded-xl bg-[#1a3068] text-white font-black text-xs flex items-center justify-center">
          #{slide.sortOrder}
        </span>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={busy || index === 0}
            onClick={() => onMove(index, -1)}
            aria-label={`Move slide ${slide.sortOrder} up`}
            className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={busy || index === total - 1}
            onClick={() => onMove(index, 1)}
            aria-label={`Move slide ${slide.sortOrder} down`}
            className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Thumbnail */}
      <div className="w-full md:w-44 h-24 rounded-xl overflow-hidden border bg-muted shrink-0">
        <img
          src={slide.imageUrl}
          alt={slide.title || `Slide #${slide.sortOrder}`}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Editable Order Number & Label */}
      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-3">
          <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
            Number
          </label>
          <input
            type="number"
            min={1}
            max={99}
            value={orderDraft}
            onChange={(e) => setOrderDraft(e.target.value)}
            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs font-bold"
          />
        </div>
        <div className="sm:col-span-7">
          <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
            Caption / Title
          </label>
          <input
            type="text"
            maxLength={160}
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="Optional label"
            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="button"
            disabled={busy || !dirty}
            onClick={() =>
              onUpdate(slide.id, {
                sortOrder: Math.min(99, Math.max(1, Math.round(Number(orderDraft) || slide.sortOrder))),
                title: titleDraft.trim() || null,
              })
            }
            className="w-full rounded-lg border bg-background hover:bg-accent px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Save
          </button>
        </div>
        <p className="sm:col-span-12 text-[11px] text-muted-foreground">
          {slide.mimeType} · {(slide.size / 1024).toFixed(0)} KB
        </p>
      </div>

      {/* Active Toggle & Delete */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={busy}
          onClick={() => onUpdate(slide.id, { isActive: !slide.isActive })}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
            slide.isActive
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
              : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
          }`}
        >
          {slide.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{slide.isActive ? "Active" : "Hidden"}</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(slide.id, slide.title)}
          aria-label={`Delete slide #${slide.sortOrder}`}
          className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
