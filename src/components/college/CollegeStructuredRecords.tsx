import {
  Award,
  ShieldCheck,
  Home,
  Building2,
  ClipboardCheck,
  BadgeIndianRupee,
  Briefcase,
  GraduationCap,
  Users,
  Microscope,
  Rocket,
  Globe2,
  FileText,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

export interface StructuredCollegeRecordsProps {
  accreditations?: any[];
  approvals?: any[];
  hostels?: any[];
  facilitiesList?: any[];
  admissions?: any[];
  scholarships?: any[];
  recruiters?: any[];
  internships?: any[];
  facultyMembers?: any[];
  researchWorks?: any[];
  startups?: any[];
  collaborations?: any[];
  documents?: any[];
}

export function CollegeStructuredRecords(props: StructuredCollegeRecordsProps) {
  const {
    accreditations = [],
    approvals = [],
    hostels = [],
    facilitiesList = [],
    admissions = [],
    scholarships = [],
    recruiters = [],
    internships = [],
    facultyMembers = [],
    researchWorks = [],
    startups = [],
    collaborations = [],
    documents = [],
  } = props;

  return (
    <div className="space-y-6">
      {/* Accreditations & Approvals */}
      {(accreditations.length > 0 || approvals.length > 0) && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Accreditations &amp; Regulatory Approvals</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {accreditations.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border bg-muted/20 space-y-1">
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>{a.body}</span>
                  {a.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-muted-foreground">
                  {[a.grade && `Grade ${a.grade}`, a.score && `Score ${a.score}`, a.cycle, a.year].filter(Boolean).join(" • ")}
                </p>
              </div>
            ))}
            {approvals.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border bg-muted/20 space-y-1">
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>{a.authority}</span>
                  {a.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-muted-foreground">
                  {[a.approvalType, a.approvalNumber && `#${a.approvalNumber}`, a.applicableTo, a.approvalYear].filter(Boolean).join(" • ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Hostels */}
      {hostels.length > 0 && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <Home className="w-4 h-4 text-primary" />
            <span>Hostel &amp; Accommodation</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {hostels.map((h) => (
              <div key={h.id} className="p-4 rounded-xl border bg-muted/20 space-y-1">
                <div className="font-bold text-sm text-foreground">{h.name} ({h.hostelType})</div>
                <p className="text-muted-foreground">
                  {[h.roomType, h.isAc ? "AC" : "Non-AC", h.annualFeeInr && `₹${h.annualFeeInr.toLocaleString("en-IN")}/yr`].filter(Boolean).join(" • ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Facilities */}
      {facilitiesList.length > 0 && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <Building2 className="w-4 h-4 text-primary" />
            <span>Campus Facilities</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {facilitiesList.map((f) => (
              <div key={f.id} className="p-3.5 rounded-xl border bg-muted/20 space-y-1">
                <div className="font-bold text-foreground">{f.name}</div>
                <div className="text-[11px] text-muted-foreground">{[f.category, f.capacity, f.operatingHours].filter(Boolean).join(" • ")}</div>
                {f.description && <p className="text-muted-foreground pt-1">{f.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admissions */}
      {admissions.length > 0 && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <ClipboardCheck className="w-4 h-4 text-primary" />
            <span>Admissions &amp; Sessions</span>
          </h2>
          <div className="space-y-3 text-xs">
            {admissions.map((a) => (
              <div key={a.id} className="p-4 rounded-xl border bg-muted/20 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-sm">Session {a.session}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">{a.status}</span>
                  {a.entranceExam && <p className="text-muted-foreground mt-1">Exam: {a.entranceExam}</p>}
                </div>
                {a.applicationUrl && (
                  <a href={a.applicationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#1a3068] px-3 py-1.5 text-white font-bold">
                    Apply <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Scholarships */}
      {scholarships.length > 0 && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <BadgeIndianRupee className="w-4 h-4 text-emerald-600" />
            <span>Scholarships &amp; Financial Aid</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {scholarships.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border bg-muted/20 space-y-1">
                <div className="font-bold text-sm text-foreground">{s.name}</div>
                <p className="text-muted-foreground">
                  {[s.providerType, s.applicableCategory, s.amountInr && `₹${s.amountInr.toLocaleString("en-IN")}`, s.feeWaiverPct && `${s.feeWaiverPct}% Waiver`].filter(Boolean).join(" • ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recruiters & Internships */}
      {(recruiters.length > 0 || internships.length > 0) && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <Briefcase className="w-4 h-4 text-primary" />
            <span>Recruiters &amp; Internships</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {recruiters.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl border bg-muted/20">
                <div className="font-bold text-foreground">{r.companyName}</div>
                <p className="text-muted-foreground">{[r.industryType, r.recruitmentYear].filter(Boolean).join(" • ")}</p>
              </div>
            ))}
            {internships.map((i) => (
              <div key={i.id} className="p-3.5 rounded-xl border bg-muted/20">
                <div className="font-bold text-foreground">{i.companyName} (Internship)</div>
                <p className="text-muted-foreground">{[i.duration, i.stipend].filter(Boolean).join(" • ")}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Faculty, Research, Startups & Collaborations */}
      {(facultyMembers.length > 0 || researchWorks.length > 0 || startups.length > 0 || collaborations.length > 0) && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <GraduationCap className="w-4 h-4 text-primary" />
            <span>Faculty, Research, Startups &amp; Collaborations</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {facultyMembers.map((f) => (
              <div key={f.id} className="p-3.5 rounded-xl border bg-muted/20 flex items-start gap-2">
                <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div><div className="font-bold">{f.name}</div><p className="text-muted-foreground">{[f.designation, f.department, f.qualification].filter(Boolean).join(" • ")}</p></div>
              </div>
            ))}
            {researchWorks.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl border bg-muted/20 flex items-start gap-2">
                <Microscope className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div><div className="font-bold">{r.title}</div><p className="text-muted-foreground">{[r.department, r.fundingOrg].filter(Boolean).join(" • ")}</p></div>
              </div>
            ))}
            {startups.map((s) => (
              <div key={s.id} className="p-3.5 rounded-xl border bg-muted/20 flex items-start gap-2">
                <Rocket className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div><div className="font-bold">{s.name}</div><p className="text-muted-foreground">{[s.founderType, s.founderName, s.incubationCentre].filter(Boolean).join(" • ")}</p></div>
              </div>
            ))}
            {collaborations.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border bg-muted/20 flex items-start gap-2">
                <Globe2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div><div className="font-bold">{c.organizationName}</div><p className="text-muted-foreground">{[c.collaborationType, c.studentBenefits].filter(Boolean).join(" • ")}</p></div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Public Documents */}
      {documents.length > 0 && (
        <section className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2 border-b pb-3">
            <FileText className="w-4 h-4 text-primary" />
            <span>Official Documents &amp; Brochures</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {documents.map((d) => (
              <a
                key={d.id}
                href={d.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border bg-muted/30 hover:bg-accent px-3.5 py-2 text-xs font-bold text-foreground"
              >
                <FileText className="w-3.5 h-3.5 text-primary" />
                <span>{d.title}</span>
                <ExternalLink className="w-3 h-3 text-muted-foreground" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
