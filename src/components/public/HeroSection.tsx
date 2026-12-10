"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { HeroSearchBox } from "@/components/public/HeroSearchBox";
import type { PublicHeroSlide } from "@/lib/hero-slider";

interface HeroSectionProps {
  slides: PublicHeroSlide[];
  intervalSeconds: number;
  popularItems: { label: string; href: string }[];
  streams: string[];
  locations: { state: string; district: string }[];
  examCount: number;
  cutoffCount: number;
  firstExamSlug: string | null;
}

export function HeroSection({
  slides,
  intervalSeconds,
  popularItems,
  streams,
  locations,
  examCount,
  cutoffCount,
  firstExamSlug,
}: HeroSectionProps) {
  // trackIndex spans 0..slides.length (where slides.length is the cloned first slide for seamless infinite forward loop)
  const [trackIndex, setTrackIndex] = useState(0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [paused, setPaused] = useState(false);

  const hasMultiple = slides.length > 1;
  const renderedSlides = hasMultiple ? [...slides, slides[0]] : slides;
  const activeDotIndex = slides.length > 0 ? trackIndex % slides.length : 0;

  useEffect(() => {
    setTransitionEnabled(false);
    setTrackIndex(0);
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransitionEnabled(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [slides.length]);

  const goNext = useCallback(() => {
    if (!hasMultiple) return;
    setTransitionEnabled(true);
    setTrackIndex((prev) => (prev >= slides.length ? slides.length : prev + 1));
  }, [hasMultiple, slides.length]);

  const goPrev = useCallback(() => {
    if (!hasMultiple) return;
    if (trackIndex === 0) {
      // Silently jump to the cloned end slide, then animate backwards 1 step
      setTransitionEnabled(false);
      setTrackIndex(slides.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTransitionEnabled(true);
          setTrackIndex(slides.length - 1);
        });
      });
      return;
    }
    setTransitionEnabled(true);
    setTrackIndex((prev) => prev - 1);
  }, [hasMultiple, slides.length, trackIndex]);

  useEffect(() => {
    if (!hasMultiple || paused) return;
    const ms = Math.max(2, intervalSeconds) * 1000;
    const timer = setInterval(goNext, ms);
    return () => clearInterval(timer);
  }, [hasMultiple, intervalSeconds, paused, goNext]);

  const resetToStart = useCallback(() => {
    setTransitionEnabled(false);
    setTrackIndex(0);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransitionEnabled(true));
    });
  }, []);

  useEffect(() => {
    if (!hasMultiple || trackIndex < slides.length) return;
    const timer = setTimeout(resetToStart, 1050);
    return () => clearTimeout(timer);
  }, [hasMultiple, slides.length, trackIndex, resetToStart]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !hasMultiple) return;
    if (trackIndex >= slides.length) {
      resetToStart();
    }
  };

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-slate-900/20 bg-slate-950 pt-12 sm:pt-16 lg:pt-20 pb-14 sm:pb-20 text-white"
    >
      {/* Background: Admin-controlled infinite forward sliding images OR clean gradient backdrop */}
      {slides.length > 0 ? (
        <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
          <div
            onTransitionEnd={handleTransitionEnd}
            className={`flex h-full ${transitionEnabled ? "transition-transform duration-1000 ease-in-out" : ""}`}
            style={{
              width: `${renderedSlides.length * 100}%`,
              transform: `translateX(-${(trackIndex * 100) / renderedSlides.length}%)`,
            }}
          >
            {renderedSlides.map((slide, idx) => (
              <div
                key={`${slide.id}-${idx}`}
                className="relative h-full shrink-0 overflow-hidden"
                style={{ width: `${100 / renderedSlides.length}%` }}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.title || `Campus slide ${(idx % slides.length) + 1}`}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            ))}
          </div>
          {/* Subtle neutral scrim so images look clear, sharp, and vibrant while keeping text readable */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/50" />
        </div>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#08122e] via-[#132a63] to-[#0b1739]" />
          <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
        </div>
      )}

      {/* Left / Right Slide Arrows */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous background slide"
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/35 hover:bg-black/55 border border-white/25 text-white backdrop-blur-sm transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next background slide"
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/35 hover:bg-black/55 border border-white/25 text-white backdrop-blur-sm transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-5 sm:space-y-6 max-w-5xl mx-auto">
          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-black tracking-tight text-white leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
            Compare Colleges, Check{" "}
            <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-200 bg-clip-text text-transparent">
              Official Cutoffs
            </span>{" "}
            &amp; Calculate Admission Odds
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-white/95 max-w-2xl mx-auto leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
            Discover universities across India, compare tuition fees and placement records, and evaluate admission cutoffs with verified institutional data.
          </p>

          {/* Elevated Glass Search Bar */}
          <div className="pt-2">
            <div className="rounded-[22px] bg-black/25 p-1.5 sm:p-2 backdrop-blur-md border border-white/25 shadow-2xl">
              <HeroSearchBox
                popularItems={popularItems}
                streams={streams}
                locations={locations}
                darkBackdrop
              />
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/colleges"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-extrabold text-[#1a3068] shadow-lg transition-all hover:bg-amber-50 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore All Colleges</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              {firstExamSlug && (
                <Link
                  href={`/college-predictor/${firstExamSlug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-black/30 backdrop-blur-md px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-black/45 hover:-translate-y-0.5"
                >
                  <Calculator className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Rank Predictor</span>
                </Link>
              )}
            </div>
          </div>

          {/* Frosted Glass KPI Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 max-w-3xl mx-auto pt-8 border-t border-white/20">
            <Link
              href={firstExamSlug ? `/exams/${firstExamSlug}` : "/colleges"}
              className="group p-4 rounded-2xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-white/20 text-left transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl sm:text-3xl font-black text-emerald-300">
                  {examCount.toLocaleString("en-IN")}
                </span>
                <span className="w-8 h-8 rounded-lg bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xs text-white font-bold mt-1.5">Entrance Exams</div>
              <div className="text-[11px] text-white/80">Dates, syllabus &amp; patterns</div>
            </Link>

            <Link
              href={firstExamSlug ? `/college-predictor/${firstExamSlug}` : "/colleges"}
              className="group p-4 rounded-2xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-white/20 text-left transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl sm:text-3xl font-black text-amber-300">
                  {cutoffCount.toLocaleString("en-IN")}
                </span>
                <span className="w-8 h-8 rounded-lg bg-rose-400/20 border border-rose-300/30 text-rose-200 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xs text-white font-bold mt-1.5">Cutoff Ranks</div>
              <div className="text-[11px] text-white/80">Verified closing ranks</div>
            </Link>

            <Link
              href="/blog"
              className="group p-4 rounded-2xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-white/20 text-left transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl sm:text-3xl font-black text-sky-200">Free</span>
                <span className="w-8 h-8 rounded-lg bg-amber-400/20 border border-amber-300/30 text-amber-200 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xs text-white font-bold mt-1.5">Expert Guidance</div>
              <div className="text-[11px] text-white/80">Counseling &amp; exam updates</div>
            </Link>
          </div>
        </div>

        {/* Slide Indicator Dots & Caption */}
        {slides.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {slides[activeDotIndex]?.title && (
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-black/40 border border-white/20 text-white backdrop-blur-sm">
                {slides[activeDotIndex].title}
              </span>
            )}
            {hasMultiple && (
              <div className="flex items-center gap-1.5 bg-black/40 border border-white/20 rounded-full px-3 py-1.5 backdrop-blur-sm">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setTransitionEnabled(true);
                      setTrackIndex(idx);
                    }}
                    aria-label={`Show background slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeDotIndex ? "w-6 bg-amber-300" : "w-2 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
