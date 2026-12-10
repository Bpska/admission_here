"use client";

import { useState } from "react";
import { Bot, Sparkles, X } from "lucide-react";
import { useCollegeComparison } from "@/components/public/CollegeComparison";
import { AiCounselorDrawer } from "@/components/ai/AiCounselorDrawer";
import type { PublicExamSummary } from "@/lib/public-site-data";

export function FloatingAiCounselor({
  exams = [],
}: {
  exams?: PublicExamSummary[];
}) {
  const [open, setOpen] = useState(false);
  const comparison = useCollegeComparison();
  const hasCompareBar = (comparison?.selected.length ?? 0) > 0;

  const bottomOffset = hasCompareBar
    ? "bottom-36 md:bottom-24"
    : "bottom-20 md:bottom-6";

  return (
    <>
      <AiCounselorDrawer
        open={open}
        onClose={() => setOpen(false)}
        exams={exams}
        variant="popup"
      />

      <div
        className={`fixed ${bottomOffset} right-4 sm:right-6 z-50 flex items-center gap-3`}
      >
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden sm:flex items-center gap-2 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-xs font-extrabold text-[#1a3068] dark:text-white shadow-[0_10px_30px_rgba(15,23,42,0.16)] hover:shadow-[0_14px_34px_rgba(26,48,104,0.24)] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Ask AI Counselor</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          </button>
        )}

        <div className={`relative ${open ? "" : "ai-float-orb"}`}>
          {!open && (
            <span
              aria-hidden="true"
              className="ai-halo-ring pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-[#1a3068]/55 via-indigo-500/45 to-[#c41e1e]/55"
            />
          )}

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? "Close AI Counselor chat" : "Open AI Counselor chat"}
            aria-expanded={open}
            className={`group relative flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-full text-white ring-2 ring-white/85 transition-all duration-300 cursor-pointer active:scale-95 ${
              open
                ? "bg-slate-900 hover:bg-slate-800 shadow-xl"
                : "bg-gradient-to-tr from-[#0f1f4a] via-[#312e81] to-[#c41e1e] shadow-[0_12px_34px_rgba(30,41,59,0.45)] hover:scale-110"
            }`}
          >
            {open ? (
              <X className="w-6 h-6 transition-transform duration-200 group-hover:rotate-90" />
            ) : (
              <>
                <Bot className="w-7 h-7 transition-transform duration-300 group-hover:scale-110" />
                <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute top-2.5 right-2.5 animate-pulse" />
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white shadow-xs" />
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
