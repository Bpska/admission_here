"use client";

import { useEffect, useState } from "react";
import { FileText, Plus, Trash2, Download, ExternalLink, Lock, Globe } from "lucide-react";

const DOC_CATEGORIES = [
  "Official College Brochure",
  "Admission Prospectus",
  "Fee Structure PDF",
  "NAAC Certificate",
  "NBA Certificate",
  "AICTE Approval Letter",
  "Affiliation Certificate",
  "Ranking Certificate",
  "Placement Report",
  "Scholarship Documents",
  "Academic Calendar",
  "Mandatory Disclosure",
  "Hostel Rules",
  "Other Documents",
];

export function CollegeDocumentsManager({ collegeId }: { collegeId: string }) {
  const [docs, setDocs] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "Official College Brochure",
    url: "",
    academicYear: "2027-28",
    isPublic: true,
    isVerified: false,
  });

  const load = async () => {
    const res = await fetch(`/api/v1/cms/colleges/${collegeId}/documents`);
    if (res.ok) {
      const json = await res.json();
      setDocs(json.documents || []);
    }
  };

  useEffect(() => {
    void load();
  }, [collegeId]);

  const addDoc = async () => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add document");
      setForm({ title: "", category: "Official College Brochure", url: "", academicYear: "2027-28", isPublic: true, isVerified: false });
      await load();
      setMsg("Document added.");
    } catch (e: any) {
      setMsg(e.message || "Error");
    } finally {
      setBusy(false);
    }
  };

  const deleteDoc = async (recordId: string) => {
    if (!window.confirm("Delete this document?")) return;
    setBusy(true);
    await fetch(`/api/v1/cms/colleges/${collegeId}/documents`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recordId }),
    });
    await load();
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#1a3068]" />
            <span>Document Library &amp; Complete Profile Export</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage brochures, certificates, placement reports, and export the complete college profile as JSON.
          </p>
        </div>
        <a
          href={`/api/v1/cms/colleges/${collegeId}/export`}
          className="inline-flex items-center gap-1.5 rounded-xl border bg-background px-4 py-2 text-xs font-bold hover:bg-accent"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Complete Profile (JSON)</span>
        </a>
      </div>

      {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Document Title *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
          {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="PDF / Document URL *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
        <input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="Academic Year" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
          Publicly Visible
        </label>
        <button type="button" disabled={busy} onClick={addDoc} className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Document
        </button>
      </div>

      <div className="divide-y rounded-xl border">
        {docs.length === 0 ? (
          <p className="p-4 text-xs text-muted-foreground text-center">No documents added yet.</p>
        ) : (
          docs.map((d) => (
            <div key={d.id} className="p-3 flex items-center justify-between text-xs gap-2">
              <div className="min-w-0">
                <span className="font-bold">{d.title}</span> [{d.category}] {d.academicYear && `• ${d.academicYear}`}
                <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                  {d.isPublic ? <Globe className="w-3 h-3 text-emerald-600" /> : <Lock className="w-3 h-3 text-amber-600" />}
                  {d.isPublic ? "Public" : "Private"}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                  Open <ExternalLink className="w-3 h-3" />
                </a>
                <button type="button" onClick={() => deleteDoc(d.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
