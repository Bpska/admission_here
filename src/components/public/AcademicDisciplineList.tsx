"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  ChevronDown,
  ChevronUp,
  Cog,
  Compass,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Laptop,
  Palette,
  PenTool,
  Pill,
  Scale,
  Sprout,
  Stethoscope,
  UtensilsCrossed,
} from "lucide-react";

export type DisciplineIconName =
  | "cog"
  | "briefcase"
  | "stethoscope"
  | "heart-pulse"
  | "pill"
  | "activity"
  | "laptop"
  | "flask"
  | "compass"
  | "scale"
  | "palette"
  | "sprout"
  | "graduation"
  | "pen"
  | "utensils"
  | "calculator"
  | "book";

export interface DisciplineRow {
  title: string;
  code: string;
  desc: string;
  href: string;
  badge: string;
  iconName: DisciplineIconName;
  iconTone: string;
}

const ICONS: Record<DisciplineIconName, typeof BookOpen> = {
  cog: Cog,
  briefcase: BriefcaseBusiness,
  stethoscope: Stethoscope,
  "heart-pulse": HeartPulse,
  pill: Pill,
  activity: Activity,
  laptop: Laptop,
  flask: FlaskConical,
  compass: Compass,
  scale: Scale,
  palette: Palette,
  sprout: Sprout,
  graduation: GraduationCap,
  pen: PenTool,
  utensils: UtensilsCrossed,
  calculator: Calculator,
  book: BookOpen,
};

export function AcademicDisciplineList({ items }: { items: DisciplineRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const hasMore = items.length > 5;
  const visibleItems = showAll ? items : items.slice(0, 5);

  return (
    <div className="space-y-2.5 sm:space-y-3">
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-card divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
        {visibleItems.map((card) => {
          const Icon = ICONS[card.iconName] || BookOpen;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group flex items-center justify-between gap-2.5 sm:gap-4 px-3 py-2.5 sm:px-5 sm:py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                <div
                  aria-hidden="true"
                  className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-full border ${card.iconTone}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-base text-foreground group-hover:text-primary transition-colors truncate leading-tight">
                      {card.title}
                    </h3>
                    <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">
                      {card.badge}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground truncate mt-0.5 leading-snug">
                    {card.code} · {card.desc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-primary group-hover:translate-x-1 transition-transform shrink-0">
                <span className="hidden sm:inline">Explore</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </Link>
          );
        })}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-0.5 sm:pt-1">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="!min-h-0 inline-flex items-center gap-1.5 rounded-lg sm:rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-bold text-foreground hover:bg-slate-50 transition-colors cursor-pointer"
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
