"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  ChevronDown,
  ChevronUp,
  Cog,
  Stethoscope,
} from "lucide-react";

export interface DisciplineRow {
  title: string;
  code: string;
  desc: string;
  href: string;
  badge: string;
  iconName: "cog" | "briefcase" | "stethoscope" | "calculator" | "book";
  iconTone: string;
}

const ICONS = {
  cog: Cog,
  briefcase: BriefcaseBusiness,
  stethoscope: Stethoscope,
  calculator: Calculator,
  book: BookOpen,
};

export function AcademicDisciplineList({ items }: { items: DisciplineRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const hasMore = items.length > 5;
  const visibleItems = showAll ? items : items.slice(0, 5);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-card divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
        {visibleItems.map((card) => {
          const Icon = ICONS[card.iconName] || BookOpen;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  aria-hidden="true"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${card.iconTone}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-foreground group-hover:text-primary transition-colors truncate">
                      {card.title}
                    </h3>
                    <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">
                      {card.badge}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {card.code} · {card.desc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-1 transition-transform shrink-0">
                <span className="hidden sm:inline">Explore</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          );
        })}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-foreground hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {showAll ? (
              <>
                <span>Show top 5</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Show all {items.length} disciplines</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
