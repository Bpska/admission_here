"use client";

import { useEffect, useState } from "react";
import { Home, Building2, ClipboardCheck, BadgeIndianRupee, Plus, Trash2 } from "lucide-react";

export function CollegeCampusRecordsManager({ collegeId }: { collegeId: string }) {
  const [tab, setTab] = useState<"hostel" | "facility" | "admission" | "scholarship">("hostel");
  const [data, setData] = useState<{
    hostels: any[];
    facilities: any[];
    admissions: any[];
    scholarships: any[];
  }>({ hostels: [], facilities: [], admissions: [], scholarships: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [hostelForm, setHostelForm] = useState({ name: "", hostelType: "Boys", roomType: "", annualFeeInr: "", messFeeInr: "", isAc: false });
  const [facForm, setFacForm] = useState({ name: "", category: "Campus", operatingHours: "", capacity: "", description: "" });
  const [admForm, setAdmForm] = useState({ session: "2027-28", status: "OPEN", entranceExam: "", applicationFeeInr: "", applicationUrl: "" });
  const [schForm, setSchForm] = useState({ name: "", scholarshipType: "Merit-Based", providerType: "Institutional", amountInr: "", feeWaiverPct: "", applicableCategory: "" });

  const load = async () => {
    const res = await fetch(`/api/v1/cms/colleges/${collegeId}/campus-life`);
    if (res.ok) {
      const json = await res.json();
      setData({
        hostels: json.hostels || [],
        facilities: json.facilities || [],
        admissions: json.admissions || [],
        scholarships: json.scholarships || [],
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
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/campus-life`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add record");
      reset();
      await load();
      setMsg("Saved.");
    } catch (e: any) {
      setMsg(e.message || "Error");
    } finally {
      setBusy(false);
    }
  };

  const deleteRecord = async (resource: "hostel" | "facility" | "admission" | "scholarship", recordId: string) => {
    if (!window.confirm("Remove this record?")) return;
    setBusy(true);
    await fetch(`/api/v1/cms/colleges/${collegeId}/campus-life`, {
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
            Hostels, Facilities, Admissions &amp; Scholarships
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage repeatable structured records for hostels, campus facilities, admission rounds, and scholarship schemes.
          </p>
        </div>
        {msg && <span className="text-xs font-semibold text-emerald-700">{msg}</span>}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "hostel", label: `Hostels (${data.hostels.length})`, icon: Home },
          { key: "facility", label: `Facilities (${data.facilities.length})`, icon: Building2 },
          { key: "admission", label: `Admissions (${data.admissions.length})`, icon: ClipboardCheck },
          { key: "scholarship", label: `Scholarships (${data.scholarships.length})`, icon: BadgeIndianRupee },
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

      {tab === "hostel" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={hostelForm.name} onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })} placeholder="Hostel Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <select value={hostelForm.hostelType} onChange={(e) => setHostelForm({ ...hostelForm, hostelType: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              <option value="Boys">Boys Hostel</option>
              <option value="Girls">Girls Hostel</option>
              <option value="Other">Other</option>
            </select>
            <input value={hostelForm.roomType} onChange={(e) => setHostelForm({ ...hostelForm, roomType: e.target.value })} placeholder="Room Type (e.g. 2-Sharing)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={hostelForm.annualFeeInr} onChange={(e) => setHostelForm({ ...hostelForm, annualFeeInr: e.target.value })} placeholder="Annual Fee (INR)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={hostelForm.messFeeInr} onChange={(e) => setHostelForm({ ...hostelForm, messFeeInr: e.target.value })} placeholder="Mess Fee (INR)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  {
                    resource: "hostel",
                    ...hostelForm,
                    annualFeeInr: hostelForm.annualFeeInr ? Number(hostelForm.annualFeeInr) : null,
                    messFeeInr: hostelForm.messFeeInr ? Number(hostelForm.messFeeInr) : null,
                  },
                  () => setHostelForm({ name: "", hostelType: "Boys", roomType: "", annualFeeInr: "", messFeeInr: "", isAc: false })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Hostel
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.hostels.map((h) => (
              <div key={h.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{h.name}</span> ({h.hostelType}) {h.roomType && `• ${h.roomType}`} {h.annualFeeInr && `• ₹${h.annualFeeInr.toLocaleString("en-IN")}/yr`}
                </div>
                <button type="button" onClick={() => deleteRecord("hostel", h.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "facility" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={facForm.name} onChange={(e) => setFacForm({ ...facForm, name: e.target.value })} placeholder="Facility Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.category} onChange={(e) => setFacForm({ ...facForm, category: e.target.value })} placeholder="Category (e.g. Library, Labs)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.operatingHours} onChange={(e) => setFacForm({ ...facForm, operatingHours: e.target.value })} placeholder="Hours (e.g. 8 AM - 10 PM)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.capacity} onChange={(e) => setFacForm({ ...facForm, capacity: e.target.value })} placeholder="Capacity (e.g. 500 Seats)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.description} onChange={(e) => setFacForm({ ...facForm, description: e.target.value })} placeholder="Description" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "facility", ...facForm },
                  () => setFacForm({ name: "", category: "Campus", operatingHours: "", capacity: "", description: "" })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Facility
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.facilities.map((f) => (
              <div key={f.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{f.name}</span> [{f.category}] {f.capacity && `• ${f.capacity}`}
                </div>
                <button type="button" onClick={() => deleteRecord("facility", f.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "admission" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={admForm.session} onChange={(e) => setAdmForm({ ...admForm, session: e.target.value })} placeholder="Session (e.g. 2027-28) *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <select value={admForm.status} onChange={(e) => setAdmForm({ ...admForm, status: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              <option value="OPEN">OPEN</option>
              <option value="UPCOMING">UPCOMING</option>
              <option value="CLOSED">CLOSED</option>
            </select>
            <input value={admForm.entranceExam} onChange={(e) => setAdmForm({ ...admForm, entranceExam: e.target.value })} placeholder="Entrance Exam (e.g. JEE Main)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={admForm.applicationFeeInr} onChange={(e) => setAdmForm({ ...admForm, applicationFeeInr: e.target.value })} placeholder="Application Fee (INR)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={admForm.applicationUrl} onChange={(e) => setAdmForm({ ...admForm, applicationUrl: e.target.value })} placeholder="Application Form URL" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  { resource: "admission", ...admForm, applicationFeeInr: admForm.applicationFeeInr ? Number(admForm.applicationFeeInr) : null },
                  () => setAdmForm({ session: "2027-28", status: "OPEN", entranceExam: "", applicationFeeInr: "", applicationUrl: "" })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Admission
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.admissions.map((a) => (
              <div key={a.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{a.session}</span> ({a.status}) {a.entranceExam && `• ${a.entranceExam}`}
                </div>
                <button type="button" onClick={() => deleteRecord("admission", a.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "scholarship" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={schForm.name} onChange={(e) => setSchForm({ ...schForm, name: e.target.value })} placeholder="Scholarship Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <select value={schForm.providerType} onChange={(e) => setSchForm({ ...schForm, providerType: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              <option value="Institutional">Institutional</option>
              <option value="Government">Government</option>
              <option value="Private">Private</option>
            </select>
            <input value={schForm.applicableCategory} onChange={(e) => setSchForm({ ...schForm, applicableCategory: e.target.value })} placeholder="Category (e.g. SC/ST, Merit)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={schForm.amountInr} onChange={(e) => setSchForm({ ...schForm, amountInr: e.target.value })} placeholder="Amount (INR)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={schForm.feeWaiverPct} onChange={(e) => setSchForm({ ...schForm, feeWaiverPct: e.target.value })} placeholder="Fee Waiver %" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                addRecord(
                  {
                    resource: "scholarship",
                    ...schForm,
                    amountInr: schForm.amountInr ? Number(schForm.amountInr) : null,
                    feeWaiverPct: schForm.feeWaiverPct ? Number(schForm.feeWaiverPct) : null,
                  },
                  () => setSchForm({ name: "", scholarshipType: "Merit-Based", providerType: "Institutional", amountInr: "", feeWaiverPct: "", applicableCategory: "" })
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Scholarship
            </button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.scholarships.map((s) => (
              <div key={s.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{s.name}</span> ({s.providerType}) {s.amountInr && `• ₹${s.amountInr.toLocaleString("en-IN")}`} {s.feeWaiverPct && `• ${s.feeWaiverPct}% waiver`}
                </div>
                <button type="button" onClick={() => deleteRecord("scholarship", s.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
