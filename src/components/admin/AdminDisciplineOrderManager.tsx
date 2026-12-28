"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Save,
} from "lucide-react";
import type { DisciplineDisplayItem } from "@/lib/academic-disciplines";

export function AdminDisciplineOrderManager({
  initialItems,
}: {
  initialItems: DisciplineDisplayItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<DisciplineDisplayItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const persistOrder = async (nextItems: DisciplineDisplayItem[], message: string) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = nextItems.map((item, idx) => ({
        key: item.key,
        sortOrder: idx + 1,
        isActive: item.isActive,
      }));
      const res = await fetch("/api/v1/cms/discipline-order", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save discipline card order.");
      setItems(json.items || nextItems.map((item, idx) => ({ ...item, sortOrder: idx + 1 })));
      setNotice(message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save discipline card order.");
    } finally {
      setSaving(false);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const renumbered = copy.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    setItems(renumbered);
  };

  const setDirectPosition = (index: number, rawNumber: string) => {
    const parsed = Number(rawNumber);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(items.length, Math.max(1, Math.round(parsed)));
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, sortOrder: clamped } : item)),
    );
  };

  const applyTypedNumbersAndSave = () => {
    const sorted = [...items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    setItems(sorted);
    void persistOrder(sorted, "Saved custom Academic Discipline serial numbering.");
  };

  const resetAlphabetical = () => {
    const sorted = [...items]
      .sort((a, b) => {
        if (a.isPredictor && !b.isPredictor) return 1;
        if (!a.isPredictor && b.isPredictor) return -1;
        return a.title.localeCompare(b.title);
      })
      .map((item, idx) => ({ ...item, sortOrder: idx + 1, isActive: true }));
    setItems(sorted);
    void persistOrder(sorted, "Reset Academic Discipline cards to alphabetical order.");
  };

  return (
    <div className="space-y-5">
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

      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border rounded-2xl p-4 shadow-xs">
        <div className="text-xs text-muted-foreground">
          Use the up/down arrows or type a serial number (#1, #2, #3...) and click{" "}
          <strong className="text-foreground">Save Card Order</strong>. Card #1 appears first in &ldquo;Explore by Academic Discipline&rdquo;.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || items.length === 0}
            onClick={resetAlphabetical}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-accent cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Alphabetical</span>
          </button>
          <button
            type="button"
            disabled={saving || items.length === 0}
            onClick={applyTypedNumbersAndSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] hover:bg-[#152754] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Card Order</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border bg-card p-8 text-center text-xs text-muted-foreground">
          No published academic disciplines or exams found yet. Add courses to published colleges first.
        </div>
      ) : (
        <div className="bg-card border rounded-2xl divide-y shadow-xs overflow-hidden">
          {items.map((item, idx) => (
            <div
              key={item.key}
              className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="w-9 h-9 rounded-xl bg-[#1a3068] text-white font-black text-xs flex items-center justify-center shrink-0">
                  #{idx + 1}
                </span>

                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={saving || idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move ${item.title} up`}
                    className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move ${item.title} down`}
                    className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                <div className="min-w-0">
                  <p className="font-bold text-sm text-foreground truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <span>Serial #</span>
                  <input
                    type="number"
                    min={1}
                    max={items.length}
                    value={item.sortOrder}
                    onChange={(e) => setDirectPosition(idx, e.target.value)}
                    className="w-16 rounded-lg border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
                  />
                </label>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setItems((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, isActive: !row.isActive } : row,
                      ),
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    item.isActive
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  {item.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{item.isActive ? "Visible" : "Hidden"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
