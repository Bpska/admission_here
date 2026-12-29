"use client";

import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, FileText, ArrowRight, Loader2 } from "lucide-react";

export interface HeroSearchBoxProps {
  liquidGlass?: boolean;
  minimalTransparent?: boolean;
}

export function HeroSearchBox({
  liquidGlass = true,
  minimalTransparent = false,
}: HeroSearchBoxProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const {
    results: suggestions,
    loading: searching,
    error: searchError,
  } = useSearchSuggestions(query, true, "all");
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setFocused(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const navigate = (href: string) => {
    setFocused(false);
    startTransition(() => router.push(href));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/colleges?q=${encodeURIComponent(trimmed)}` : "/colleges");
  };

  return (
    <div
      ref={containerRef}
      className={
        minimalTransparent
          ? "relative w-full max-w-[290px] sm:max-w-md"
          : "relative w-full max-w-3xl mx-auto"
      }
      onKeyDown={(event) => {
        if (event.key === "Escape") setFocused(false);
      }}
    >
      {minimalTransparent ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-full bg-transparent border border-white/60 hover:border-white/85 focus-within:border-white px-3 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2 transition-colors"
        >
          <button
            type="submit"
            disabled={pending}
            aria-label="Search"
            className="!min-h-0 p-0 bg-transparent text-white/90 hover:text-white shrink-0 flex items-center justify-center cursor-pointer"
          >
            {pending ? (
              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>
          <input
            type="text"
            aria-label="Search colleges, courses and blogs"
            autoComplete="off"
            onFocus={() => setFocused(true)}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
            }}
            placeholder="Search colleges, courses, cities…"
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-white/80 focus:outline-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]"
          />
        </form>
      ) : (
      <form
        onSubmit={handleSubmit}
        className={
          liquidGlass
            ? "rounded-full bg-white/15 backdrop-blur-2xl p-1 sm:p-2 border border-white/35 shadow-[0_12px_40px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.45)] transition-all focus-within:bg-white/22 focus-within:border-white/55 flex items-center gap-1 sm:gap-2"
            : "bg-white rounded-2xl p-2 shadow-xl border border-slate-200 flex items-center gap-2"
        }
      >
        <div className="flex-1 min-w-0 flex items-center px-2.5 sm:px-4 py-1 sm:py-2 gap-1.5 sm:gap-3">
          <Search
            className={`w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0 ${
              liquidGlass ? "text-white/90" : "text-slate-400"
            }`}
          />
          <input
            type="text"
            aria-label="Search colleges, courses and blogs"
            autoComplete="off"
            onFocus={() => setFocused(true)}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
            }}
            placeholder="Search colleges, cities, courses or blog topics…"
            className={
              liquidGlass
                ? "w-full bg-transparent text-xs sm:text-base text-white placeholder:text-white/80 focus:outline-none"
                : "w-full bg-transparent text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
            }
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className={
            liquidGlass
              ? "!min-h-0 px-3 sm:px-6 py-1.5 sm:py-2.5 rounded-full font-bold text-[11px] sm:text-sm text-white bg-white/25 hover:bg-white/35 active:bg-white/40 border border-white/40 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] transition-all flex items-center justify-center gap-1 sm:gap-2 shrink-0 cursor-pointer"
              : "px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-[#1a3068] hover:bg-[#152754] transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          }
        >
          <span>{pending ? "Searching…" : "Search"}</span>
          {pending ? (
            <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
          ) : (
            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
          )}
        </button>
      </form>
      )}

      {focused && query.trim().length >= 2 && (
        <div className="absolute top-auto left-0 right-0 z-30 mt-2 rounded-2xl border border-white/40 bg-white/95 backdrop-blur-xl shadow-2xl overflow-hidden text-left">
          {searching ? (
            <p role="status" className="p-4 text-sm text-slate-500">
              Finding suggestions…
            </p>
          ) : suggestions.length ? (
            <ul
              aria-label="College and blog suggestions"
              className="divide-y divide-slate-100 max-h-80 overflow-y-auto"
            >
              {suggestions.map((college) => (
                <li key={college.id}>
                  <Link
                    href={college.href}
                    onClick={() => setFocused(false)}
                    className="block px-4 py-3 hover:bg-slate-50 focus:bg-slate-50"
                  >
                    <span className="block text-sm font-semibold text-slate-900">
                      {college.title}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      {college.type === "college" ? (
                        <MapPin className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {college.type === "college" ? "College" : "Blog"} ·{" "}
                      {college.subtitle}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="p-4 text-sm text-slate-500">
              {searchError
                ? "Suggestions unavailable. Press Search to view results."
                : "No matching suggestions. Try another college, topic, or course."}
            </p>
          )}
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full border-t px-4 py-3 text-left text-sm font-semibold text-primary hover:bg-slate-50 cursor-pointer"
          >
            View all college results <ArrowRight className="ml-1 inline h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
