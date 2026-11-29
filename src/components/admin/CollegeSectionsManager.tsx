"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Edit3,
  X,
} from "lucide-react";
import {
  COLLEGE_ITEM_TYPES,
  isCollegeItemFilled,
  type CollegeItemContent,
  type CollegeItemType,
} from "@/lib/college-sections-map";
import { CollegeItemBlockRenderer } from "@/components/college/CollegeDynamicSections";
import { RichTextEditor } from "@/components/admin/RichTextEditor";

export interface AdminCollegeItem {
  id: string;
  sectionId: string;
  key: string;
  title: string;
  order: number;
  isVisible: boolean;
  type: string;
  content: CollegeItemContent;
}

export interface AdminCollegeSection {
  id: string;
  collegeId: string;
  key: string;
  title: string;
  icon: string;
  order: number;
  isVisible: boolean;
  items: AdminCollegeItem[];
}

export function CollegeSectionsManager({
  collegeId,
  collegeName,
  initialSections,
}: {
  collegeId: string;
  collegeName: string;
  initialSections: AdminCollegeSection[];
}) {
  const [sections, setSections] = useState<AdminCollegeSection[]>(initialSections);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSections[0]?.id || ""
  );
  const [editingItem, setEditingItem] = useState<AdminCollegeItem | null>(null);
  const [previewItem, setPreviewItem] = useState<AdminCollegeItem | null>(null);
  const [newSubTopicTitle, setNewSubTopicTitle] = useState("");
  const [newSubTopicType, setNewSubTopicType] = useState<CollegeItemType>("paragraph");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  const notify = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    if (type === "success") {
      setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 4000);
    }
  };

  const handleSeedDefaults = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to seed sections");
      setSections(json.sections || []);
      if (!selectedSectionId && json.sections?.[0]?.id) {
        setSelectedSectionId(json.sections[0].id);
      }
      notify("success", json.message || "Default 14 sections seeded.");
    } catch (err: any) {
      notify("error", err.message || "Failed to seed sections");
    } finally {
      setBusy(false);
    }
  };

  const handleSectionPatch = async (payload: Record<string, any>, successMsg?: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update section");
      setSections(json.sections || []);
      if (successMsg) notify("success", successMsg);
    } catch (err: any) {
      notify("error", err.message || "Failed to update section");
    } finally {
      setBusy(false);
    }
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections(copy);
    void handleSectionPatch({ action: "reorder", orderedIds: copy.map((s) => s.id) });
  };

  const handleCreateItem = async () => {
    if (!selectedSection || newSubTopicTitle.trim().length < 2) {
      notify("error", "Enter a sub-topic title (at least 2 characters).");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionId: selectedSection.id,
          title: newSubTopicTitle.trim(),
          type: newSubTopicType,
          content: {},
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add sub-topic");
      setSections((prev) =>
        prev.map((s) =>
          s.id === selectedSection.id ? { ...s, items: [...s.items, json.item] } : s
        )
      );
      setNewSubTopicTitle("");
      setEditingItem(json.item);
      notify("success", `Added "${json.item.title}".`);
    } catch (err: any) {
      notify("error", err.message || "Failed to add sub-topic");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveItem = async (itemToSave: AdminCollegeItem) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections/items`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          itemId: itemToSave.id,
          title: itemToSave.title,
          type: itemToSave.type,
          isVisible: itemToSave.isVisible,
          content: itemToSave.content,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save item");
      setSections((prev) =>
        prev.map((s) =>
          s.id === itemToSave.sectionId
            ? { ...s, items: s.items.map((it) => (it.id === itemToSave.id ? json.item : it)) }
            : s
        )
      );
      setEditingItem(null);
      notify("success", `Saved "${json.item.title}".`);
    } catch (err: any) {
      notify("error", err.message || "Failed to save item");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleItemVisibility = async (item: AdminCollegeItem) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections/items`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggleVisibility",
          itemId: item.id,
          isVisible: !item.isVisible,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to toggle visibility");
      setSections((prev) =>
        prev.map((s) =>
          s.id === item.sectionId
            ? { ...s, items: s.items.map((it) => (it.id === item.id ? json.item : it)) }
            : s
        )
      );
    } catch (err: any) {
      notify("error", err.message || "Failed to toggle visibility");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (item: AdminCollegeItem) => {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/sections/items`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete item");
      setSections((prev) =>
        prev.map((s) =>
          s.id === item.sectionId
            ? { ...s, items: s.items.filter((it) => it.id !== item.id) }
            : s
        )
      );
      if (editingItem?.id === item.id) setEditingItem(null);
      notify("success", `Deleted "${item.title}".`);
    } catch (err: any) {
      notify("error", err.message || "Failed to delete item");
    } finally {
      setBusy(false);
    }
  };

  const moveItem = async (section: AdminCollegeSection, index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= section.items.length) return;
    const copy = [...section.items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections((prev) => prev.map((s) => (s.id === section.id ? { ...s, items: copy } : s)));
    await fetch(`/api/v1/cms/colleges/${collegeId}/sections/items`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder",
        sectionId: section.id,
        orderedIds: copy.map((i) => i.id),
      }),
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1a3068]" />
            <span>{collegeName} — 14-Section Information Manager</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Empty sub-topics stay hidden on the public page automatically until you fill them.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleSeedDefaults}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] px-4 py-2 text-xs font-bold text-white hover:bg-[#152754] disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{busy ? "Working…" : "Seed Default Sections"}</span>
        </button>
      </div>

      {toast && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {sections.length === 0 ? (
        <div className="rounded-2xl border bg-card p-10 text-center space-y-3">
          <p className="text-sm font-bold text-foreground">No sections initialized yet.</p>
          <p className="text-xs text-muted-foreground">
            Click <strong>Seed Default Sections</strong> above to create all 14 sections and sub-topics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: 14 Sections List */}
          <div className="lg:col-span-4 rounded-2xl border bg-card overflow-hidden shadow-xs self-start">
            <div className="px-4 py-3 border-b bg-muted/30 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Sections ({sections.length})
            </div>
            <div className="divide-y max-h-[70vh] overflow-y-auto">
              {sections.map((sec, idx) => {
                const filledCount = sec.items.filter((i) => isCollegeItemFilled(i.content)).length;
                const isSelected = selectedSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`p-3 flex items-center justify-between gap-2 transition-colors ${
                      isSelected ? "bg-blue-50/70 border-l-4 border-l-[#1a3068]" : "hover:bg-muted/20"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSectionId(sec.id);
                        setEditingItem(null);
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-bold text-foreground truncate">{sec.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {filledCount}/{sec.items.length} filled
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={busy || idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || idx === sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleSectionPatch({
                            action: "toggleVisibility",
                            sectionId: sec.id,
                            isVisible: !sec.isVisible,
                          })
                        }
                        className="p-1 rounded hover:bg-muted cursor-pointer"
                        title={sec.isVisible ? "Visible on public page" : "Hidden"}
                      >
                        {sec.isVisible ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Sub-topics for Selected Section */}
          <div className="lg:col-span-8 space-y-5">
            {selectedSection && (
              <div className="rounded-2xl border bg-card p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-foreground">
                      {selectedSection.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Click <strong>Edit</strong> on any sub-topic to add paragraphs, lists, stat boxes, cards, tables, or PDFs.
                    </p>
                  </div>
                </div>

                {/* Add custom sub-topic */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/20 p-3">
                  <input
                    type="text"
                    value={newSubTopicTitle}
                    onChange={(e) => setNewSubTopicTitle(e.target.value)}
                    placeholder="Add custom sub-topic title..."
                    className="flex-1 min-w-[180px] rounded-lg border bg-background px-3 py-1.5 text-xs"
                  />
                  <select
                    value={newSubTopicType}
                    onChange={(e) => setNewSubTopicType(e.target.value as CollegeItemType)}
                    className="rounded-lg border bg-background px-2.5 py-1.5 text-xs"
                  >
                    {COLLEGE_ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCreateItem}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {/* Sub-topics list */}
                <div className="divide-y rounded-xl border">
                  {selectedSection.items.map((item, idx) => {
                    const filled = isCollegeItemFilled(item.content);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-muted/10"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-xs sm:text-sm text-foreground">
                              {item.title}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                filled
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {filled ? "Filled" : "Empty"}
                            </span>
                            <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                              {item.type}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busy || idx === 0}
                            onClick={() => moveItem(selectedSection, idx, -1)}
                            className="p-1.5 rounded border hover:bg-accent disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={busy || idx === selectedSection.items.length - 1}
                            onClick={() => moveItem(selectedSection, idx, 1)}
                            className="p-1.5 rounded border hover:bg-accent disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleItemVisibility(item)}
                            className="p-1.5 rounded border hover:bg-accent cursor-pointer"
                            title={item.isVisible ? "Visible" : "Hidden"}
                          >
                            {item.isVisible ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                          </button>
                          {filled && (
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold hover:bg-accent cursor-pointer"
                            >
                              Preview
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingItem(structuredClone(item))}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1a3068] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#152754] cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteItem(item)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ITEM EDITOR */}
            {editingItem && (
              <ItemEditorPanel
                item={editingItem}
                busy={busy}
                onChange={setEditingItem}
                onSave={() => handleSaveItem(editingItem)}
                onCancel={() => setEditingItem(null)}
              />
            )}
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-base text-foreground">
                User Panel Preview: {previewItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg border hover:bg-accent cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CollegeItemBlockRenderer content={previewItem.content || {}} />
          </div>
        </div>
      )}
    </div>
  );
}

function ItemEditorPanel({
  item,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  item: AdminCollegeItem;
  busy: boolean;
  onChange: (next: AdminCollegeItem) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const c = item.content || {};
  const setContent = (patch: Partial<CollegeItemContent>) =>
    onChange({ ...item, content: { ...c, ...patch } });

  return (
    <div className="rounded-2xl border-2 border-[#1a3068]/30 bg-card p-5 shadow-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase text-primary">Editing Sub-Topic</span>
          <h3 className="text-base font-extrabold text-foreground">{item.title}</h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-accent cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block text-xs font-semibold">
          Sub-Topic Title
          <input
            type="text"
            value={item.title}
            onChange={(e) => onChange({ ...item, title: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-xs font-semibold"
          />
        </label>
        <label className="block text-xs font-semibold">
          Primary Content Type
          <select
            value={item.type}
            onChange={(e) => onChange({ ...item, type: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-xs"
          >
            {COLLEGE_ITEM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Paragraph Editor */}
      {item.type === "paragraph" && (
        <RichTextEditor
          label="Paragraph Content"
          value={c.paragraph || ""}
          onChange={(val) => setContent({ paragraph: val })}
          disabled={busy}
        />
      )}

      {/* List Editor */}
      {item.type === "list" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Bullet Points</span>
            <button
              type="button"
              onClick={() => setContent({ list: [...(c.list || []), { text: "" }] })}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Point
            </button>
          </div>
          {(c.list || []).map((row, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={row.text}
                onChange={(e) =>
                  setContent({
                    list: (c.list || []).map((r, idx) =>
                      idx === i ? { ...r, text: e.target.value } : r
                    ),
                  })
                }
                placeholder="Bullet point text..."
                className="flex-1 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setContent({ list: (c.list || []).filter((_, idx) => idx !== i) })
                }
                className="text-xs text-red-600 px-2 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Highlights Editor */}
      {item.type === "highlights" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Highlight Stat Boxes</span>
            <button
              type="button"
              onClick={() =>
                setContent({ highlights: [...(c.highlights || []), { label: "", value: "" }] })
              }
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Stat
            </button>
          </div>
          {(c.highlights || []).map((row, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
              <input
                type="text"
                value={row.label}
                onChange={(e) =>
                  setContent({
                    highlights: (c.highlights || []).map((r, idx) =>
                      idx === i ? { ...r, label: e.target.value } : r
                    ),
                  })
                }
                placeholder="Label (e.g. Highest Package)"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) =>
                  setContent({
                    highlights: (c.highlights || []).map((r, idx) =>
                      idx === i ? { ...r, value: e.target.value } : r
                    ),
                  })
                }
                placeholder="Value (e.g. 42 LPA)"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setContent({ highlights: (c.highlights || []).filter((_, idx) => idx !== i) })
                }
                className="text-xs text-red-600 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Key-Value Editor */}
      {item.type === "keyValue" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Key-Value Rows</span>
            <button
              type="button"
              onClick={() =>
                setContent({ keyValue: [...(c.keyValue || []), { label: "", value: "" }] })
              }
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Row
            </button>
          </div>
          {(c.keyValue || []).map((row, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
              <input
                type="text"
                value={row.label}
                onChange={(e) =>
                  setContent({
                    keyValue: (c.keyValue || []).map((r, idx) =>
                      idx === i ? { ...r, label: e.target.value } : r
                    ),
                  })
                }
                placeholder="Label"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) =>
                  setContent({
                    keyValue: (c.keyValue || []).map((r, idx) =>
                      idx === i ? { ...r, value: e.target.value } : r
                    ),
                  })
                }
                placeholder="Value"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setContent({ keyValue: (c.keyValue || []).filter((_, idx) => idx !== i) })
                }
                className="text-xs text-red-600 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Cards Editor */}
      {item.type === "cards" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Cards</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  cards: [...(c.cards || []), { title: "", description: "", image: "", link: "" }],
                })
              }
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Card
            </button>
          </div>
          {(c.cards || []).map((card, i) => (
            <div key={i} className="rounded-xl border p-3 space-y-2 bg-muted/20">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={card.title}
                  onChange={(e) =>
                    setContent({
                      cards: (c.cards || []).map((r, idx) =>
                        idx === i ? { ...r, title: e.target.value } : r
                      ),
                    })
                  }
                  placeholder="Card Title *"
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={card.image || ""}
                  onChange={(e) =>
                    setContent({
                      cards: (c.cards || []).map((r, idx) =>
                        idx === i ? { ...r, image: e.target.value } : r
                      ),
                    })
                  }
                  placeholder="Image URL (optional)"
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={card.description || ""}
                onChange={(e) =>
                  setContent({
                    cards: (c.cards || []).map((r, idx) =>
                      idx === i ? { ...r, description: e.target.value } : r
                    ),
                  })
                }
                placeholder="Short description..."
                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={card.link || ""}
                  onChange={(e) =>
                    setContent({
                      cards: (c.cards || []).map((r, idx) =>
                        idx === i ? { ...r, link: e.target.value } : r
                      ),
                    })
                  }
                  placeholder="External link URL (optional)"
                  className="flex-1 rounded-lg border bg-background px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setContent({ cards: (c.cards || []).filter((_, idx) => idx !== i) })
                  }
                  className="text-xs text-red-600 px-2 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table Editor */}
      {item.type === "table" && (
        <div className="space-y-3">
          <label className="block text-xs font-semibold">
            Table Columns (comma-separated)
            <input
              type="text"
              value={(c.table?.columns || []).join(", ")}
              onChange={(e) => {
                const cols = e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                setContent({ table: { columns: cols, rows: c.table?.rows || [] } });
              }}
              placeholder="e.g. Programme, Duration, Annual Fee, Intake"
              className="mt-1 w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
            />
          </label>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Rows</span>
            <button
              type="button"
              onClick={() => {
                const cols = c.table?.columns?.length ? c.table.columns : ["Column 1", "Column 2"];
                setContent({
                  table: {
                    columns: cols,
                    rows: [...(c.table?.rows || []), cols.map(() => "")],
                  },
                });
              }}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Row
            </button>
          </div>
          {(c.table?.rows || []).map((row, rIdx) => (
            <div key={rIdx} className="flex flex-wrap items-center gap-2">
              {(c.table?.columns || []).map((_, cIdx) => (
                <input
                  key={cIdx}
                  type="text"
                  value={row[cIdx] || ""}
                  onChange={(e) => {
                    const nextRows = (c.table?.rows || []).map((r, i) =>
                      i === rIdx ? r.map((cell, j) => (j === cIdx ? e.target.value : cell)) : r
                    );
                    setContent({ table: { columns: c.table?.columns || [], rows: nextRows } });
                  }}
                  placeholder={c.table?.columns[cIdx] || `Col ${cIdx + 1}`}
                  className="flex-1 min-w-[100px] rounded-lg border bg-background px-2.5 py-1.5 text-xs"
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  setContent({
                    table: {
                      columns: c.table?.columns || [],
                      rows: (c.table?.rows || []).filter((_, i) => i !== rIdx),
                    },
                  })
                }
                className="text-xs text-red-600 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Media Editor */}
      {item.type === "media" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Images &amp; Videos</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  media: [...(c.media || []), { url: "", caption: "", kind: "image" }],
                })
              }
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Media
            </button>
          </div>
          {(c.media || []).map((m, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
              <input
                type="text"
                value={m.url}
                onChange={(e) =>
                  setContent({
                    media: (c.media || []).map((r, idx) =>
                      idx === i ? { ...r, url: e.target.value } : r
                    ),
                  })
                }
                placeholder="Image or Video URL"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={m.caption || ""}
                onChange={(e) =>
                  setContent({
                    media: (c.media || []).map((r, idx) =>
                      idx === i ? { ...r, caption: e.target.value } : r
                    ),
                  })
                }
                placeholder="Caption (optional)"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setContent({ media: (c.media || []).filter((_, idx) => idx !== i) })
                }
                className="text-xs text-red-600 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Document Links Editor */}
      {item.type === "documentLinks" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Document / PDF Links</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  documentLinks: [...(c.documentLinks || []), { label: "", url: "" }],
                })
              }
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent cursor-pointer"
            >
              + Add Document
            </button>
          </div>
          {(c.documentLinks || []).map((doc, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
              <input
                type="text"
                value={doc.label}
                onChange={(e) =>
                  setContent({
                    documentLinks: (c.documentLinks || []).map((r, idx) =>
                      idx === i ? { ...r, label: e.target.value } : r
                    ),
                  })
                }
                placeholder="Document Label (e.g. NAAC Certificate)"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={doc.url}
                onChange={(e) =>
                  setContent({
                    documentLinks: (c.documentLinks || []).map((r, idx) =>
                      idx === i ? { ...r, url: e.target.value } : r
                    ),
                  })
                }
                placeholder="PDF / Document URL"
                className="sm:col-span-2 rounded-lg border bg-background px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setContent({
                    documentLinks: (c.documentLinks || []).filter((_, idx) => idx !== i),
                  })
                }
                className="text-xs text-red-600 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t">
        <label className="block text-xs font-semibold">
          Information Source (optional)
          <input
            type="text"
            value={c.source || ""}
            onChange={(e) => setContent({ source: e.target.value })}
            placeholder="e.g. Official Prospectus 2026-27"
            className="mt-1 w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
          />
        </label>
        <label className="block text-xs font-semibold">
          Last Verification Date (optional)
          <input
            type="date"
            value={c.lastVerifiedAt || ""}
            onChange={(e) => setContent({ lastVerifiedAt: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
          />
        </label>
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-accent cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{busy ? "Saving…" : "Save Sub-Topic"}</span>
        </button>
      </div>
    </div>
  );
}
