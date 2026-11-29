"use client";

import { useEffect, useState } from "react";
import { Award, ShieldCheck, Image as ImageIcon, Phone, Plus, Trash2, CheckCircle2 } from "lucide-react";

const GALLERY_CATEGORIES = [
  "Campus",
  "Classrooms",
  "Laboratories",
  "Library",
  "Hostel",
  "Sports Facilities",
  "Placement Events",
  "Cultural Activities",
  "Technical Events",
  "Startup & Innovation",
  "College Achievements",
];

const APPROVAL_AUTHORITIES = ["AICTE", "UGC", "PCI", "INC", "NMC", "BCI", "NCTE", "Council of Architecture", "Other"];

export function CollegeProfileExtrasManager({ collegeId }: { collegeId: string }) {
  const [tab, setTab] = useState<"accreditation" | "approval" | "media" | "contact">("accreditation");
  const [data, setData] = useState<{
    accreditations: any[];
    approvals: any[];
    mediaItems: any[];
    contacts: any[];
  }>({ accreditations: [], approvals: [], mediaItems: [], contacts: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // Form states
  const [accForm, setAccForm] = useState({ body: "NAAC", grade: "", score: "", cycle: "", year: "", certificateUrl: "", isVerified: false });
  const [appForm, setAppForm] = useState({ authority: "AICTE", approvalType: "", approvalNumber: "", applicableTo: "", approvalYear: "", verificationUrl: "", isVerified: false });
  const [medForm, setMedForm] = useState({ category: "Campus", url: "", title: "", caption: "", altText: "", isFeatured: false });
  const [conForm, setConForm] = useState({ department: "Admissions", contactName: "", phone: "", email: "", whatsapp: "" });

  const load = async () => {
    const res = await fetch(`/api/v1/cms/colleges/${collegeId}/profile-extras`);
    if (res.ok) {
      const json = await res.json();
      setData({
        accreditations: json.accreditations || [],
        approvals: json.approvals || [],
        mediaItems: json.mediaItems || [],
        contacts: json.contacts || [],
      });
    }
  };

  useEffect(() => {
    void load();
  }, [collegeId]);

  const addRecord = async (payload: Record<string, any>, reset: () => void) => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/profile-extras`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add record");
      reset();
      await load();
      setMsg("Added successfully.");
    } catch (e: any) {
      setMsg(e.message || "Error");
    } finally {
      setBusy(false);
    }
  };

  const deleteRecord = async (resource: "accreditation" | "approval" | "media" | "contact", recordId: string) => {
    if (!window.confirm("Remove this record?")) return;
    setBusy(true);
    await fetch(`/api/v1/cms/colleges/${collegeId}/profile-extras`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource, recordId }),
    });
    await load();
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h2 className="text-lg font-extrabold text-foreground">
            Structured Accreditations, Approvals, Categorized Gallery &amp; Contacts
          </h2>
          <p className="text-xs text-muted-foreground">
            Add repeatable recognition records, categorized media items, and department contacts.
          </p>
        </div>
        {msg && <span className="text-xs font-semibold text-emerald-700">{msg}</span>}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "accreditation", label: `Accreditations (${data.accreditations.length})`, icon: Award },
          { key: "approval", label: `Approvals (${data.approvals.length})`, icon: ShieldCheck },
          { key: "media", label: `Categorized Gallery (${data.mediaItems.length})`, icon: ImageIcon },
          { key: "contact", label: `Department Contacts (${data.contacts.length})`, icon: Phone },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as any)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === t.key ? "bg-[#1a3068] text-white border-[#1a3068]" : "bg-background hover:bg-muted"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "accreditation" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={accForm.body} onChange={(e) => setAccForm({ ...accForm, body: e.target.value })} placeholder="Body (NAAC, NBA, Other)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={accForm.grade} onChange={(e) => setAccForm({ ...accForm, grade: e.target.value })} placeholder="Grade (e.g. A++)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={accForm.score} onChange={(e) => setAccForm({ ...accForm, score: e.target.value })} placeholder="Score / CGPA (e.g. 3.65)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={accForm.cycle} onChange={(e) => setAccForm({ ...accForm, cycle: e.target.value })} placeholder="Cycle (e.g. Cycle 3)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={accForm.year} onChange={(e) => setAccForm({ ...accForm, year: e.target.value })} placeholder="Year (e.g. 2025)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={accForm.certificateUrl} onChange={(e) => setAccForm({ ...accForm, certificateUrl: e.target.value })} placeholder="Certificate PDF URL" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={accForm.isVerified} onChange={(e) => setAccForm({ ...accForm, isVerified: e.target.checked })} />
              Verified
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "accreditation", ...accForm, year: accForm.year ? Number(accForm.year) : null },
                  () => setAccForm({ body: "NAAC", grade: "", score: "", cycle: "", year: "", certificateUrl: "", isVerified: false })
                )
              }
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Accreditation
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.accreditations.map((a) => (
              <div key={a.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{a.body}</span> {a.grade && `• Grade ${a.grade}`} {a.score && `• Score ${a.score}`} {a.year && `(${a.year})`}
                  {a.isVerified && <CheckCircle2 className="inline w-3.5 h-3.5 text-emerald-600 ml-1.5" />}
                </div>
                <button type="button" onClick={() => deleteRecord("accreditation", a.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "approval" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <select value={appForm.authority} onChange={(e) => setAppForm({ ...appForm, authority: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              {APPROVAL_AUTHORITIES.map((auth) => <option key={auth} value={auth}>{auth}</option>)}
            </select>
            <input value={appForm.approvalType} onChange={(e) => setAppForm({ ...appForm, approvalType: e.target.value })} placeholder="Approval Type" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={appForm.approvalNumber} onChange={(e) => setAppForm({ ...appForm, approvalNumber: e.target.value })} placeholder="Approval Number" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={appForm.applicableTo} onChange={(e) => setAppForm({ ...appForm, applicableTo: e.target.value })} placeholder="Applicable Institution / Programme" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={appForm.approvalYear} onChange={(e) => setAppForm({ ...appForm, approvalYear: e.target.value })} placeholder="Approval Year" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={appForm.verificationUrl} onChange={(e) => setAppForm({ ...appForm, verificationUrl: e.target.value })} placeholder="Official Verification URL" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={appForm.isVerified} onChange={(e) => setAppForm({ ...appForm, isVerified: e.target.checked })} />
              Verified
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "approval", ...appForm, approvalYear: appForm.approvalYear ? Number(appForm.approvalYear) : null },
                  () => setAppForm({ authority: "AICTE", approvalType: "", approvalNumber: "", applicableTo: "", approvalYear: "", verificationUrl: "", isVerified: false })
                )
              }
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Approval
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.approvals.map((a) => (
              <div key={a.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{a.authority}</span> {a.approvalNumber && `• #${a.approvalNumber}`} {a.applicableTo && `• ${a.applicableTo}`}
                  {a.isVerified && <CheckCircle2 className="inline w-3.5 h-3.5 text-emerald-600 ml-1.5" />}
                </div>
                <button type="button" onClick={() => deleteRecord("approval", a.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "media" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <select value={medForm.category} onChange={(e) => setMedForm({ ...medForm, category: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={medForm.url} onChange={(e) => setMedForm({ ...medForm, url: e.target.value })} placeholder="Image URL *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={medForm.title} onChange={(e) => setMedForm({ ...medForm, title: e.target.value })} placeholder="Image Title" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={medForm.caption} onChange={(e) => setMedForm({ ...medForm, caption: e.target.value })} placeholder="Caption" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={medForm.altText} onChange={(e) => setMedForm({ ...medForm, altText: e.target.value })} placeholder="Alt Text" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "media", ...medForm },
                  () => setMedForm({ category: "Campus", url: "", title: "", caption: "", altText: "", isFeatured: false })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Media
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.mediaItems.map((m) => (
              <div key={m.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">[{m.category}]</span> {m.title || m.url}
                </div>
                <button type="button" onClick={() => deleteRecord("media", m.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "contact" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={conForm.department} onChange={(e) => setConForm({ ...conForm, department: e.target.value })} placeholder="Department *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={conForm.contactName} onChange={(e) => setConForm({ ...conForm, contactName: e.target.value })} placeholder="Contact Person" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={conForm.phone} onChange={(e) => setConForm({ ...conForm, phone: e.target.value })} placeholder="Phone" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={conForm.email} onChange={(e) => setConForm({ ...conForm, email: e.target.value })} placeholder="Email" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={conForm.whatsapp} onChange={(e) => setConForm({ ...conForm, whatsapp: e.target.value })} placeholder="WhatsApp" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "contact", ...conForm },
                  () => setConForm({ department: "Admissions", contactName: "", phone: "", email: "", whatsapp: "" })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Contact
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.contacts.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{c.department}</span> {c.contactName && `• ${c.contactName}`} {c.phone && `• ${c.phone}`} {c.email && `• ${c.email}`}
                </div>
                <button type="button" onClick={() => deleteRecord("contact", c.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
