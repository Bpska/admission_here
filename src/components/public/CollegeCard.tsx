"use client";

import { collegeOwnershipLabel } from "@/lib/college-ownership";
import { collegeProgramHref } from "@/lib/college-programs";
import { useCollegeComparison } from "./CollegeComparison";
import Link from "next/link";
import { useState } from "react";
import { 
  Building2, 
  MapPin, 
  Award, 
  IndianRupee, 
  Briefcase, 
  Download, 
  CheckSquare, 
  Square,
  ChevronRight,
  ShieldCheck,
  Star
} from "lucide-react";
import { LeadCaptureModal } from "./LeadCaptureModal";
import { BrochureDownloadModal } from "./BrochureDownloadModal";
import { LeadCtaType } from "@prisma/client";
import { formatInr } from "@/lib/utils";

export interface CollegeCardData {
  id: string;
  slug: string;
  name: string;
  programKey?: string;
  shortName?: string | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  brochurePdfUrl?: string | null;
  city: string;
  state: string;
  estYear?: number | null;
  ownershipType: string;
  naacGrade?: string | null;
  nirfRank?: number | null;
  ratingOverall: number;
  reviewCount: number;
  featuredCourse?: {
    degree: string;
    stream?: string;
    specialization: string;
    totalFeesInr: number | null;
  } | null;
  latestPlacement?: {
    batchYear: number;
    averagePackageInr: bigint | number | null;
    highestPackageInr: bigint | number | null;
  } | null;
}

interface CollegeCardProps {
  college: CollegeCardData;
  isCompared?: boolean;
  onToggleCompare?: (college: CollegeCardData) => void;
  compactMobile?: boolean;
  hideCompareShowRating?: boolean;
  customRating?: number | null;
}

export function CollegeCard({
  college,
  isCompared,
  onToggleCompare,
  compactMobile = false,
  hideCompareShowRating = false,
  customRating,
}: CollegeCardProps) {
  const comparison = useCollegeComparison();
  onToggleCompare = onToggleCompare || comparison?.toggle;
  isCompared = isCompared ?? comparison?.selected.some(c => c.id === college.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [ctaType, setCtaType] = useState<LeadCtaType>(LeadCtaType.APPLY_NOW);
  const displayRating =
    typeof customRating === "number" && customRating > 0
      ? customRating
      : college.ratingOverall > 0
        ? college.ratingOverall
        : null;

  const openModal = (type: LeadCtaType) => {
    setCtaType(type);
    setModalOpen(true);
  };

  return (
    <>
      <div
        className={`bg-card border overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col group relative ${
          compactMobile
            ? "rounded-xl shadow-[0_2px_10px_rgba(15,31,74,0.06)] border-slate-200/90"
            : "rounded-xl"
        }`}
      >
        {/* Top Header / Badges */}
        <div
          className={
            compactMobile
              ? "px-2.5 py-2 sm:p-5 flex items-center sm:items-start gap-2 sm:gap-4"
              : "p-4 sm:p-5 flex items-start gap-4 flex-1"
          }
        >
          {/* Logo */}
          <div
            className={
              compactMobile
                ? "w-9 h-9 sm:w-16 sm:h-16 rounded-lg sm:rounded-xl border bg-muted/30 p-0.5 sm:p-1.5 shrink-0 flex items-center justify-center overflow-hidden"
                : "w-14 h-14 sm:w-16 sm:h-16 rounded-xl border bg-muted/30 p-1.5 shrink-0 flex items-center justify-center overflow-hidden"
            }
          >
            {college.logoUrl ? (
              <img
                src={college.logoUrl}
                alt={`${college.name} Logo`}
                className="w-full h-full object-contain"
              />
            ) : (
              <Building2
                className={
                  compactMobile
                    ? "w-5 h-5 sm:w-8 sm:h-8 text-muted-foreground"
                    : "w-8 h-8 text-muted-foreground"
                }
              />
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            {/* Badges — compact inline on desktop, hidden extra row on mobile to keep height tiny */}
            <div
              className={
                compactMobile
                  ? "hidden sm:flex flex-wrap items-center gap-2 mb-1"
                  : "flex flex-wrap items-center gap-2 mb-1"
              }
            >
              {!hideCompareShowRating && college.nirfRank && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <Award className="w-3 h-3" /> NIRF #{college.nirfRank}
                </span>
              )}
              {college.naacGrade && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3 h-3" /> NAAC {college.naacGrade}
                </span>
              )}
              <span className="text-[11px] text-muted-foreground">
                {collegeOwnershipLabel(college.ownershipType)}
              </span>
            </div>

            <Link
              href={college.programKey ? collegeProgramHref(college.slug, college.programKey) : `/college/${college.slug}`}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-inset"
            >
              <h3
                className={
                  compactMobile
                    ? "font-bold text-xs sm:text-lg text-foreground hover:text-primary transition-colors line-clamp-1 leading-tight"
                    : "font-bold text-base sm:text-lg text-foreground hover:text-primary transition-colors line-clamp-1"
                }
              >
                {college.name}
              </h3>
            </Link>

            <div
              className={
                compactMobile
                  ? "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1"
                  : "flex items-center gap-2 text-xs text-muted-foreground mt-1"
              }
            >
              <span className="flex items-center gap-0.5 sm:gap-1 truncate">
                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" /> {college.city}, {college.state}
              </span>
              {compactMobile && college.featuredCourse?.totalFeesInr != null && (
                <span className="sm:hidden inline-flex items-center font-bold text-slate-700">
                  · ₹{formatInr(college.featuredCourse.totalFeesInr)}
                </span>
              )}
              {compactMobile && !hideCompareShowRating && college.nirfRank && (
                <span className="sm:hidden inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0 rounded-full bg-amber-500/10 text-amber-700">
                  NIRF #{college.nirfRank}
                </span>
              )}
              {!hideCompareShowRating && college.reviewCount > 0 && college.ratingOverall > 0 && (
                <>
                  <span className={compactMobile ? "hidden sm:inline" : ""}>•</span>
                  <span className={compactMobile ? "hidden sm:inline text-amber-600 font-bold" : "text-amber-600 font-bold"}>
                    ★ {college.ratingOverall.toFixed(1)}
                  </span>
                  <span className={compactMobile ? "hidden sm:inline text-[11px]" : "text-[11px]"}>
                    ({college.reviewCount} reviews)
                  </span>
                </>
              )}
            </div>

            {/* Quick Stats Grid (shown on sm+ desktop; kept out of mobile compact card so actions sit cleanly on line 2) */}
            <div
              className={
                compactMobile
                  ? "hidden sm:grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t text-xs"
                  : "grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t text-xs"
              }
            >
              <div>
                <span className="text-[11px] text-muted-foreground block leading-tight">
                  {college.featuredCourse ? college.featuredCourse.degree : "Tuition Fee"}
                </span>
                <span className="font-bold text-foreground flex items-center mt-0.5">
                  <IndianRupee className="w-3 h-3 mr-0.5 shrink-0" />
                  <span className="truncate">
                    {college.featuredCourse
                      ? formatInr(college.featuredCourse.totalFeesInr)
                      : "Check Details"}
                  </span>
                </span>
              </div>

              <div>
                <span className="text-[11px] text-muted-foreground block leading-tight">
                  {college.programKey ? "Programme placement" : "Avg Package"}
                </span>
                <span className="font-bold text-emerald-600 flex items-center mt-0.5">
                  <Briefcase className="w-3 h-3 mr-1 shrink-0" />
                  <span className="truncate">
                    {college.latestPlacement
                      ? formatInr(college.latestPlacement.averagePackageInr)
                      : "Not available"}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Footer (Line 2 on mobile compact cards) */}
        <div
          className={
            compactMobile
              ? "bg-muted/30 px-2.5 py-1.5 sm:px-4 sm:py-3 border-t flex items-center justify-between gap-1.5 sm:gap-2 text-[10px] sm:text-xs"
              : "bg-muted/30 px-4 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
          }
        >
          {/* Left Footer Slot: Star Rating (when hideCompareShowRating) OR Compare Checkbox */}
          {hideCompareShowRating ? (
            displayRating !== null ? (
              <div
                aria-label={`Rated ${displayRating.toFixed(1)} out of 5`}
                className="relative z-10 inline-flex items-center gap-1"
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const fillPct = Math.max(0, Math.min(1, displayRating - (n - 1))) * 100;
                    return (
                      <span
                        key={n}
                        className="relative inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                      >
                        <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-300 fill-slate-200" />
                        {fillPct > 0 && (
                          <span
                            className="absolute inset-y-0 left-0 overflow-hidden"
                            style={{ width: `${fillPct}%` }}
                          >
                            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 fill-amber-400" />
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
                <span className="font-extrabold text-[11px] sm:text-xs text-slate-800 ml-0.5">
                  {displayRating.toFixed(1)}
                </span>
              </div>
            ) : (
              <span />
            )
          ) : (
            onToggleCompare && (
              <button
                aria-pressed={Boolean(isCompared)}
                onClick={() => onToggleCompare!(college)}
                className={`relative z-10 flex items-center gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground font-medium cursor-pointer ${
                  compactMobile ? "!min-h-0 py-0.5" : ""
                }`}
              >
                {isCompared ? (
                  <CheckSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                ) : (
                  <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                )}
                <span>Compare</span>
              </button>
            )
          )}

          {/* Action CTAs */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            <button
              onClick={() => openModal(LeadCtaType.DOWNLOAD_BROCHURE)}
              className={`relative z-10 rounded-md sm:rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                compactMobile ? "!min-h-0 px-2 py-1 sm:px-3 sm:py-1.5" : "px-3 py-1.5"
              }`}
            >
              <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#1a3068]" />
              <span>Brochure</span>
            </button>

            <button
              onClick={() => openModal(LeadCtaType.APPLY_NOW)}
              className={`relative z-10 rounded-md sm:rounded-lg bg-[#C41E1E] text-white font-bold hover:bg-[#a81919] transition-colors flex items-center gap-0.5 sm:gap-1 cursor-pointer shadow-xs active:scale-95 ${
                compactMobile
                  ? "!min-h-0 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-xs"
                  : "px-3.5 py-1.5"
              }`}
            >
              <span>Apply Now</span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <BrochureDownloadModal open={modalOpen && ctaType === LeadCtaType.DOWNLOAD_BROCHURE} onClose={() => setModalOpen(false)} collegeId={college.id} collegeName={college.name} />
      <LeadCaptureModal
        open={modalOpen && ctaType !== LeadCtaType.DOWNLOAD_BROCHURE}
        onClose={() => setModalOpen(false)}
        collegeId={college.id}
        defaultCourse={college.programKey ? college.featuredCourse?.degree : undefined}
        defaultStream={college.programKey ? college.featuredCourse?.stream : undefined}
        collegeName={college.name}
        ctaType={ctaType}
        brochureUrl={college.brochurePdfUrl || undefined}
      />
    </>
  );
}

