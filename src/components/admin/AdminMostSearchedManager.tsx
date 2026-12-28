"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type { MostSearchedCardItem } from "@/lib/most-searched";
import {
  getMostSearchedIconMeta,
  MOST_SEARCHED_ICON_OPTIONS,
} from "@/lib/most-searched-icons";
import { publicPortalUrl } from "@/lib/app-ports";

export interface PublishedCollegeChoice {
  slug: string;
  name: string;
  shortName: string | null;
  city: string;
  state: string;
}

export function AdminMostSearchedManager({
  initialCards,
  publishedColleges,
}: {
  initialCards: MostSearchedCardItem[];
  publishedColleges: PublishedCollegeChoice[];
}) {
  const router = useRouter();
  const [cards, setCards] = useState<MostSearchedCardItem[]>(initialCards);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // New card form state
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newIcon, setNewIcon] = useState("GraduationCap");
  const [creating, setCreating] = useState(false);

  const collegeMap = useMemo(
    () => new Map(publishedColleges.map((c) => [c.slug, c])),
    [publishedColleges],
  );

  const reloadCards = async () => {
    const res = await fetch("/api/v1/cms/most-searched", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setCards(json.cards || []);
    }
    router.refresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) {
      setError("Please enter both a card title and description.");
      return;
    }
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/cms/most-searched", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDesc.trim(),
          icon: newIcon,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to create card.");
      setNewTitle("");
      setNewDesc("");
      setNewIcon("GraduationCap");
      setNotice(`Created "${json.card.title}". Now assign colleges below.`);
      await reloadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create card.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (
    id: string,
    patch: Partial<{
      title: string;
      description: string;
      icon: string;
      sortOrder: number;
      isActive: boolean;
      collegeSlugs: string[];
    }>,
    successMessage?: string,
  ) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/cms/most-searched/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to update card.");
      if (successMessage) setNotice(successMessage);
      await reloadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update card.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveCard = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= cards.length) return;
    const copy = [...cards];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const orders = copy.map((c, idx) => ({ id: c.id, sortOrder: idx + 1 }));
    setCards(copy.map((c, idx) => ({ ...c, sortOrder: idx + 1 })));
    setBusyId(moved.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/cms/most-searched", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders }),
      });
      if (!res.ok) throw new Error("Failed to reorder cards.");
      setNotice("Card display order updated.");
      await reloadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder cards.");
      await reloadCards();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete the card "${title}" from Most Searched Colleges?`)) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/cms/most-searched/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete card.");
      setNotice(`Deleted "${title}".`);
      await reloadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete card.");
    } finally {
      setBusyId(null);
    }
  };

  const NewIcon = getMostSearchedIconMeta(newIcon).icon;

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

      {/* Create New Card */}
      <form
        onSubmit={handleCreate}
        className="bg-card border rounded-2xl p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 border-b pb-3">
          <Plus className="w-4 h-4 text-[#1a3068]" />
          <h2 className="font-bold text-sm text-foreground">
            Create New &ldquo;Most Searched Colleges&rdquo; Card
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-4 space-y-1">
            <label className="font-semibold text-muted-foreground">Card Title *</label>
            <input
              type="text"
              maxLength={120}
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Colleges Under ₹1 Lakh"
              className="w-full rounded-xl border bg-background px-3 py-2"
            />
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="font-semibold text-muted-foreground">Card Icon</label>
            <div className="flex items-center gap-2">
              <span
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${getMostSearchedIconMeta(newIcon).tone}`}
              >
                <NewIcon className="w-4 h-4" />
              </span>
              <select
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                className="w-full rounded-xl border bg-background px-2.5 py-2"
              >
                {MOST_SEARCHED_ICON_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-5 space-y-1">
            <label className="font-semibold text-muted-foreground">Short Description *</label>
            <input
              type="text"
              maxLength={320}
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief 1-line summary shown inside the card..."
              className="w-full rounded-xl border bg-background px-3 py-2"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] hover:bg-[#152754] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>Add Most Searched Card</span>
        </button>
      </form>

      {/* Cards & Assigned Colleges */}
      <div className="space-y-4">
        {cards.map((card, index) => (
          <CardEditorRow
            key={card.id}
            card={card}
            index={index}
            total={cards.length}
            busy={busyId === card.id}
            publishedColleges={publishedColleges}
            collegeMap={collegeMap}
            onMove={handleMoveCard}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))}
        {cards.length === 0 && (
          <div className="rounded-2xl border bg-card p-8 text-center text-xs text-muted-foreground">
            No cards created yet. Add your first &ldquo;Most Searched Colleges&rdquo; card above.
          </div>
        )}
      </div>
    </div>
  );
}

function CardEditorRow({
  card,
  index,
  total,
  busy,
  publishedColleges,
  collegeMap,
  onMove,
  onUpdate,
  onDelete,
}: {
  card: MostSearchedCardItem;
  index: number;
  total: number;
  busy: boolean;
  publishedColleges: PublishedCollegeChoice[];
  collegeMap: Map<string, PublishedCollegeChoice>;
  onMove: (index: number, delta: -1 | 1) => void;
  onUpdate: (
    id: string,
    patch: Partial<{
      title: string;
      description: string;
      icon: string;
      isActive: boolean;
      collegeSlugs: string[];
    }>,
    successMessage?: string,
  ) => void;
  onDelete: (id: string, title: string) => void;
}) {
  const [titleDraft, setTitleDraft] = useState(card.title);
  const [descDraft, setDescDraft] = useState(card.description);
  const [iconDraft, setIconDraft] = useState(card.icon);
  const [collegeQuery, setCollegeQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("");

  const dirty =
    titleDraft.trim() !== card.title ||
    descDraft.trim() !== card.description ||
    iconDraft !== card.icon;

  const iconMeta = getMostSearchedIconMeta(iconDraft);
  const IconComp = iconMeta.icon;

  const availableColleges = useMemo(() => {
    const q = collegeQuery.trim().toLowerCase();
    const assigned = new Set(card.collegeSlugs);
    return publishedColleges.filter((c) => {
      if (assigned.has(c.slug)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.shortName || "").toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q)
      );
    });
  }, [publishedColleges, card.collegeSlugs, collegeQuery]);

  const handleAddCollege = () => {
    if (!selectedSlug) return;
    const next = [...card.collegeSlugs, selectedSlug];
    setSelectedSlug("");
    onUpdate(card.id, { collegeSlugs: next }, `Added college to "${card.title}".`);
  };

  const handleRemoveCollege = (slug: string) => {
    const next = card.collegeSlugs.filter((s) => s !== slug);
    onUpdate(card.id, { collegeSlugs: next }, `Removed college from "${card.title}".`);
  };

  const handleMoveCollege = (cIdx: number, delta: -1 | 1) => {
    const target = cIdx + delta;
    if (target < 0 || target >= card.collegeSlugs.length) return;
    const copy = [...card.collegeSlugs];
    const [moved] = copy.splice(cIdx, 1);
    copy.splice(target, 0, moved);
    onUpdate(card.id, { collegeSlugs: copy }, `Updated college order inside "${card.title}".`);
  };

  return (
    <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              disabled={busy || index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="Move card up"
              className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={busy || index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label="Move card down"
              className="p-1 rounded border bg-background hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          </div>

          <span
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${iconMeta.tone}`}
          >
            <IconComp className="w-5 h-5" />
          </span>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 flex-1 min-w-0 text-xs">
            <input
              type="text"
              maxLength={120}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              className="md:col-span-5 rounded-lg border bg-background px-3 py-1.5 font-bold"
              placeholder="Card title"
            />
            <select
              value={iconDraft}
              onChange={(e) => setIconDraft(e.target.value)}
              className="md:col-span-3 rounded-lg border bg-background px-2.5 py-1.5"
            >
              {MOST_SEARCHED_ICON_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              maxLength={320}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              className="md:col-span-4 rounded-lg border bg-background px-3 py-1.5"
              placeholder="Card description"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy || !dirty}
            onClick={() =>
              onUpdate(
                card.id,
                {
                  title: titleDraft.trim(),
                  description: descDraft.trim(),
                  icon: iconDraft,
                },
                `Saved changes to "${titleDraft.trim()}".`,
              )
            }
            className="inline-flex items-center gap-1 rounded-xl bg-[#1a3068] hover:bg-[#152754] text-white px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onUpdate(
                card.id,
                { isActive: !card.isActive },
                `${card.title} is now ${!card.isActive ? "visible" : "hidden"}.`,
              )
            }
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              card.isActive
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            {card.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{card.isActive ? "Active" : "Hidden"}</span>
          </button>

          <a
            href={publicPortalUrl(`/colleges?collection=${card.slug}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-accent"
          >
            <span>Open</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(card.id, card.title)}
            aria-label={`Delete ${card.title}`}
            className="p-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Assign Colleges Inside This Card */}
      <div className="space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-foreground">
            Colleges Shown When User Clicks This Card ({card.collegeSlugs.length})
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <input
            type="text"
            value={collegeQuery}
            onChange={(e) => setCollegeQuery(e.target.value)}
            placeholder="Search colleges by name, city, or state..."
            className="md:col-span-4 rounded-xl border bg-background px-3 py-2"
          />
          <select
            aria-label={`Add college to ${card.title}`}
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="md:col-span-6 rounded-xl border bg-background px-3 py-2"
          >
            <option value="">
              {availableColleges.length > 0
                ? "Select a published college to add to this card..."
                : "No more published colleges available"}
            </option>
            {availableColleges.slice(0, 100).map((col) => (
              <option key={col.slug} value={col.slug}>
                {col.name} ({col.city}, {col.state})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy || !selectedSlug}
            onClick={handleAddCollege}
            className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-[#1a3068] bg-[#1a3068]/5 hover:bg-[#1a3068]/10 text-[#1a3068] font-bold px-3 py-2 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add College</span>
          </button>
        </div>

        {card.collegeSlugs.length === 0 ? (
          <p className="text-muted-foreground text-[11px] bg-muted/30 rounded-lg px-3 py-2">
            No colleges assigned to this card yet. Select colleges above to populate it.
          </p>
        ) : (
          <div className="divide-y rounded-xl border bg-background">
            {card.collegeSlugs.map((slug, cIdx) => {
              const info = collegeMap.get(slug);
              return (
                <div
                  key={slug}
                  className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">
                      {info ? info.name : slug}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {info ? `${info.city}, ${info.state}` : "College slug"} ·{" "}
                      <span className="font-mono">/college/{slug}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={busy || cIdx === 0}
                      onClick={() => handleMoveCollege(cIdx, -1)}
                      aria-label="Move college up"
                      className="p-1 rounded border hover:bg-muted disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || cIdx === card.collegeSlugs.length - 1}
                      onClick={() => handleMoveCollege(cIdx, 1)}
                      aria-label="Move college down"
                      className="p-1 rounded border hover:bg-muted disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveCollege(slug)}
                      aria-label="Remove college"
                      className="p-1 rounded border text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
