"use client";

import { useEffect, useState } from "react";
import { Briefcase, Users, Microscope, Rocket, Globe2, Plus, Trash2, GraduationCap } from "lucide-react";

type ResourceTab = "recruiter" | "internship" | "faculty" | "research" | "startup" | "collaboration";

export function CollegeAcademicRecordsManager({ collegeId }: { collegeId: string }) {
  const [tab, setTab] = useState<ResourceTab>("recruiter");
  const [data, setData] = useState<{
    recruiters: any[];
    internships: any[];
    facultyMembers: any[];
    researchWorks: any[];
    startups: any[];
    collaborations: any[];
  }>({ recruiters: [], internships: [], facultyMembers: [], researchWorks: [], startups: [], collaborations: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [recForm, setRecForm] = useState({ companyName: "", industryType: "", jobRoles: "", recruitmentYear: "", studentsRecruited: "", packageInr: "" });
  const [intForm, setIntForm] = useState({ companyName: "", internshipType: "", duration: "", stipend: "", eligibleCourses: "", isPaid: true });
  const [facForm, setFacForm] = useState({ name: "", designation: "", department: "", qualification: "", experienceYrs: "", specialization: "" });
  const [resForm, setResForm] = useState({ title: "", category: "", department: "", year: "", fundingOrg: "", fundingAmount: "" });
  const [strForm, setStrForm] = useState({ name: "", founderName: "", founderType: "Student", category: "", incubationCentre: "", fundingDetails: "" });
  const [colForm, setColForm] = useState({ organizationName: "", collaborationType: "", studentBenefits: "", mouDocumentUrl: "" });

  const load = async () => {
    const res = await fetch(`/api/v1/cms/colleges/${collegeId}/academic-records`);
    if (res.ok) {
      const json = await res.json();
      setData({
        recruiters: json.recruiters || [],
        internships: json.internships || [],
        facultyMembers: json.facultyMembers || [],
        researchWorks: json.researchWorks || [],
        startups: json.startups || [],
        collaborations: json.collaborations || [],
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
      const res = await fetch(`/api/v1/cms/colleges/${collegeId}/academic-records`, {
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

  const deleteRecord = async (resource: ResourceTab, recordId: string) => {
    if (!window.confirm("Remove this record?")) return;
    setBusy(true);
    await fetch(`/api/v1/cms/colleges/${collegeId}/academic-records`, {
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
            Recruiters, Internships, Faculty, Research, Startups &amp; Collaborations
          </h2>
          <p className="text-xs text-muted-foreground">
            Optional structured records for career outcomes, faculty profiles, research grants, startups, and MoUs.
          </p>
        </div>
        {msg && <span className="text-xs font-semibold text-emerald-700">{msg}</span>}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "recruiter", label: `Recruiters (${data.recruiters.length})`, icon: Briefcase },
          { key: "internship", label: `Internships (${data.internships.length})`, icon: GraduationCap },
          { key: "faculty", label: `Faculty (${data.facultyMembers.length})`, icon: Users },
          { key: "research", label: `Research (${data.researchWorks.length})`, icon: Microscope },
          { key: "startup", label: `Startups (${data.startups.length})`, icon: Rocket },
          { key: "collaboration", label: `Collaborations (${data.collaborations.length})`, icon: Globe2 },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as ResourceTab)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === t.key ? "bg-[#1a3068] text-white border-[#1a3068]" : "bg-background hover:bg-muted"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "recruiter" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={recForm.companyName} onChange={(e) => setRecForm({ ...recForm, companyName: e.target.value })} placeholder="Company Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={recForm.industryType} onChange={(e) => setRecForm({ ...recForm, industryType: e.target.value })} placeholder="Industry (e.g. IT, Core)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={recForm.jobRoles} onChange={(e) => setRecForm({ ...recForm, jobRoles: e.target.value })} placeholder="Job Roles" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={recForm.recruitmentYear} onChange={(e) => setRecForm({ ...recForm, recruitmentYear: e.target.value })} placeholder="Year (e.g. 2026)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={recForm.packageInr} onChange={(e) => setRecForm({ ...recForm, packageInr: e.target.value })} placeholder="Package (INR)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "recruiter", ...recForm, recruitmentYear: recForm.recruitmentYear ? Number(recForm.recruitmentYear) : null, studentsRecruited: recForm.studentsRecruited ? Number(recForm.studentsRecruited) : null, packageInr: recForm.packageInr ? Number(recForm.packageInr) : null }, () => setRecForm({ companyName: "", industryType: "", jobRoles: "", recruitmentYear: "", studentsRecruited: "", packageInr: "" }))} className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Recruiter</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.recruiters.map((r) => (
              <div key={r.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{r.companyName}</span> {r.industryType && `• ${r.industryType}`} {r.recruitmentYear && `(${r.recruitmentYear})`}</div>
                <button type="button" onClick={() => deleteRecord("recruiter", r.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "internship" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={intForm.companyName} onChange={(e) => setIntForm({ ...intForm, companyName: e.target.value })} placeholder="Company Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={intForm.duration} onChange={(e) => setIntForm({ ...intForm, duration: e.target.value })} placeholder="Duration (e.g. 6 Months)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={intForm.stipend} onChange={(e) => setIntForm({ ...intForm, stipend: e.target.value })} placeholder="Stipend (e.g. ₹25,000/mo)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={intForm.eligibleCourses} onChange={(e) => setIntForm({ ...intForm, eligibleCourses: e.target.value })} placeholder="Eligible Courses" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "internship", ...intForm }, () => setIntForm({ companyName: "", internshipType: "", duration: "", stipend: "", eligibleCourses: "", isPaid: true }))} className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Internship</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.internships.map((i) => (
              <div key={i.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{i.companyName}</span> {i.duration && `• ${i.duration}`} {i.stipend && `• ${i.stipend}`}</div>
                <button type="button" onClick={() => deleteRecord("internship", i.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "faculty" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={facForm.name} onChange={(e) => setFacForm({ ...facForm, name: e.target.value })} placeholder="Faculty Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.designation} onChange={(e) => setFacForm({ ...facForm, designation: e.target.value })} placeholder="Designation (e.g. Professor)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.department} onChange={(e) => setFacForm({ ...facForm, department: e.target.value })} placeholder="Department" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={facForm.qualification} onChange={(e) => setFacForm({ ...facForm, qualification: e.target.value })} placeholder="Qualification (e.g. PhD)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input type="number" value={facForm.experienceYrs} onChange={(e) => setFacForm({ ...facForm, experienceYrs: e.target.value })} placeholder="Experience (Years)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "faculty", ...facForm, experienceYrs: facForm.experienceYrs ? Number(facForm.experienceYrs) : null }, () => setFacForm({ name: "", designation: "", department: "", qualification: "", experienceYrs: "", specialization: "" }))} className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Faculty</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.facultyMembers.map((f) => (
              <div key={f.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{f.name}</span> {f.designation && `• ${f.designation}`} {f.department && `• ${f.department}`}</div>
                <button type="button" onClick={() => deleteRecord("faculty", f.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "research" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} placeholder="Research Title *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={resForm.department} onChange={(e) => setResForm({ ...resForm, department: e.target.value })} placeholder="Department" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={resForm.fundingOrg} onChange={(e) => setResForm({ ...resForm, fundingOrg: e.target.value })} placeholder="Funding Org (e.g. DST, AICTE)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={resForm.fundingAmount} onChange={(e) => setResForm({ ...resForm, fundingAmount: e.target.value })} placeholder="Funding Amount" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "research", ...resForm, year: resForm.year ? Number(resForm.year) : null }, () => setResForm({ title: "", category: "", department: "", year: "", fundingOrg: "", fundingAmount: "" }))} className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Research</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.researchWorks.map((r) => (
              <div key={r.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{r.title}</span> {r.fundingOrg && `• ${r.fundingOrg}`}</div>
                <button type="button" onClick={() => deleteRecord("research", r.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "startup" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={strForm.name} onChange={(e) => setStrForm({ ...strForm, name: e.target.value })} placeholder="Startup Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={strForm.founderName} onChange={(e) => setStrForm({ ...strForm, founderName: e.target.value })} placeholder="Founder Name" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <select value={strForm.founderType} onChange={(e) => setStrForm({ ...strForm, founderType: e.target.value })} className="rounded-lg border bg-background px-3 py-1.5 text-xs">
              <option value="Student">Student</option>
              <option value="Alumni">Alumni</option>
              <option value="Faculty">Faculty</option>
            </select>
            <input value={strForm.incubationCentre} onChange={(e) => setStrForm({ ...strForm, incubationCentre: e.target.value })} placeholder="Incubation Centre" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "startup", ...strForm }, () => setStrForm({ name: "", founderName: "", founderType: "Student", category: "", incubationCentre: "", fundingDetails: "" }))} className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Startup</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.startups.map((s) => (
              <div key={s.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{s.name}</span> ({s.founderType}) {s.founderName && `• ${s.founderName}`}</div>
                <button type="button" onClick={() => deleteRecord("startup", s.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "collaboration" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl border bg-muted/20 p-3.5">
            <input value={colForm.organizationName} onChange={(e) => setColForm({ ...colForm, organizationName: e.target.value })} placeholder="Organization Name *" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={colForm.collaborationType} onChange={(e) => setColForm({ ...colForm, collaborationType: e.target.value })} placeholder="Type (e.g. Industry MoU, Exchange)" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <input value={colForm.studentBenefits} onChange={(e) => setColForm({ ...colForm, studentBenefits: e.target.value })} placeholder="Benefits for Students" className="rounded-lg border bg-background px-3 py-1.5 text-xs" />
            <button type="button" disabled={busy} onClick={() => addRecord({ resource: "collaboration", ...colForm }, () => setColForm({ organizationName: "", collaborationType: "", studentBenefits: "", mouDocumentUrl: "" }))} className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="w-3.5 h-3.5" /> Add Collaboration</button>
          </div>
          <div className="divide-y rounded-xl border">
            {data.collaborations.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                <div><span className="font-bold">{c.organizationName}</span> {c.collaborationType && `• ${c.collaborationType}`}</div>
                <button type="button" onClick={() => deleteRecord("collaboration", c.id)} className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
