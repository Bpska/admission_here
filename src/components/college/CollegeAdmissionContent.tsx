import { CheckCircle2, Calendar, FileText, ArrowRight } from "lucide-react";

import type { Prisma } from "@prisma/client";

export function CollegeAdmissionContent({ college }: { college: Prisma.CollegeGetPayload<{}> }) {


  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
          {college.name} Admission Process 2027
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Institution-published admission information. Confirm current eligibility, application dates and selection requirements with the institute.
        </p>
      </div>

      {college.admissionHtml ? (
        <div
          className="prose prose-slate dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed p-6 bg-card border rounded-2xl shadow-xs"
          dangerouslySetInnerHTML={{ __html: college.admissionHtml }}
        />
      ) : (
        <div className="bg-card border rounded-2xl p-6 sm:p-8 space-y-4 shadow-xs">
          <h3 className="font-bold text-base text-foreground">Admissions Overview</h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Verified admission requirements have not been added for {college.name}. Contact the institute for current programme eligibility, entrance examinations and application instructions.
          </p>
        </div>
      )}
    </div>
  );
}
