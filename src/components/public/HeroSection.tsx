"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { HeroSearchBox } from "@/components/public/HeroSearchBox";
import type { PublicHeroSlide } from "@/lib/hero-slider";

interface HeroSectionProps {
  slides: PublicHeroSlide[];
  intervalSeconds: number;
  popularItems?: { label: string; href: string }[];
}

export function HeroSection({
  slides,
  intervalSeconds,
}: HeroSectionProps) {
  // trackIndex spans 0..slides.length (where slides.length is the cloned first slide for seamless infinite forward loop)
  const [trackIndex, setTrackIndex] = useState(0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [paused, setPaused] = useState(false);

  const hasMultiple = slides.length > 1;
  const renderedSlides = hasMultiple ? [...slides, slides[0]] : slides;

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
      className="relative overflow-hidden border-b border-slate-900/20 bg-slate-950 min-h-[230px] sm:min-h-[560px] lg:min-h-[640px] flex flex-col justify-end pt-8 pb-11 sm:pt-20 sm:pb-16 lg:pb-20 text-white"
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
                className="relative h-full shrink-0 overflow-hidden bg-slate-950"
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
          {/* Subtle bottom-left scrim so sliding images stay bright & clear while bottom-left text is crisp */}
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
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

      {/* Center-Bottom Sliding College Name (no border, compact) */}
      {slides.length > 0 && (() => {
        const activeSlide = slides[trackIndex % slides.length];
        if (!activeSlide?.title) return null;
        const label = (
          <span className="inline-block text-center text-xs sm:text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] tracking-tight px-2 py-0.5 hover:underline">
            {activeSlide.title}
          </span>
        );
        return (
          <div className="pointer-events-auto absolute inset-x-0 bottom-1.5 sm:bottom-3 z-20 flex justify-center px-4">
            {activeSlide.linkUrl ? (
              <Link href={activeSlide.linkUrl}>{label}</Link>
            ) : (
              label
            )}
          </div>
        );
      })()}

      {/* Foreground Content — Lower Left (lifted slightly above bottom edge) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-left space-y-1.5 sm:space-y-2.5 max-w-md sm:max-w-lg">
          {/* Main Tagline */}
          <h1 className="text-lg sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
            Your Future{" "}
            <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-200 bg-clip-text text-transparent">
              Starts Here.
            </span>
          </h1>

          {/* 2-Line Compact Description */}
          <p className="text-[11px] sm:text-sm lg:text-[15px] text-white/90 font-medium leading-snug drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            Find the right college. Choose the right career.
            <br />
            Build the future you dream of.
          </p>

          {/* Single Pure-Transparent Search Box with Search Icon */}
          <div className="pt-1 sm:pt-1.5">
            <HeroSearchBox minimalTransparent />
          </div>
        </div>
      </div>
    </section>
  );
}
