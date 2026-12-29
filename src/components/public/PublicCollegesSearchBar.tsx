"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

export interface CollegeLocationOption {
  state: string;
  district: string;
}

interface PublicCollegesSearchBarProps {
  locations: CollegeLocationOption[];
  initialQuery?: string;
  initialState?: string;
  initialDistrict?: string;
  pathStream?: string;
  hideLocationFilters?: boolean;
}

export function PublicCollegesSearchBar({
  locations,
  initialQuery = "",
  initialState = "",
  initialDistrict = "",
  pathStream = "",
  hideLocationFilters = false,
}: PublicCollegesSearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const [query, setQuery] = useState(initialQuery);
  const [selectedState, setSelectedState] = useState(initialState);
  const [selectedDistrict, setSelectedDistrict] = useState(initialDistrict);

  const availableStates = useMemo(
    () => Array.from(new Set(locations.map((l) => l.state.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [locations],
  );

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const matched = availableStates.find((s) => s.toLowerCase() === initialState.trim().toLowerCase());
    setSelectedState(matched || initialState);
  }, [initialState, availableStates]);

  const availableDistricts = useMemo(() => {
    const stateLower = selectedState.trim().toLowerCase();
    const source = stateLower ? locations.filter((l) => l.state.trim().toLowerCase() === stateLower) : locations;
    return Array.from(new Set(source.map((l) => l.district.trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [locations, selectedState]);

  useEffect(() => {
    const matched = availableDistricts.find((d) => d.toLowerCase() === initialDistrict.trim().toLowerCase());
    setSelectedDistrict(matched || initialDistrict);
  }, [initialDistrict, availableDistricts]);

  const navigateWith = (nextQ: string, nextState: string, nextDistrict: string) => {
    const basePath = pathname.startsWith("/colleges/sections/") ? pathname : "/colleges";
    const params = new URLSearchParams(searchParams.toString());

    if (pathStream && !params.get("stream") && !params.get("course")) {
      params.set("stream", pathStream);
    }

    if (nextQ.trim()) params.set("q", nextQ.trim());
    else params.delete("q");

    if (nextState.trim()) params.set("state", nextState.trim());
    else params.delete("state");

    if (nextDistrict.trim()) params.set("district", nextDistrict.trim());
    else params.delete("district");

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${basePath}?${qs}` : basePath);
    });
  };

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const stateLower = nextState.trim().toLowerCase();
    const validForNext = new Set(
      (stateLower ? locations.filter((l) => l.state.trim().toLowerCase() === stateLower) : locations)
        .map((l) => l.district.trim().toLowerCase())
        .filter(Boolean),
    );
    const nextDistrict =
      selectedDistrict && validForNext.has(selectedDistrict.trim().toLowerCase()) ? selectedDistrict : "";
    setSelectedDistrict(nextDistrict);
    navigateWith(query, nextState, nextDistrict);
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    navigateWith(query, selectedState, nextDistrict);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWith(query, selectedState, selectedDistrict);
  };

  const hasFilters = Boolean(query.trim() || selectedState.trim() || selectedDistrict.trim());

  const handleReset = () => {
    setQuery("");
    setSelectedState("");
    setSelectedDistrict("");
    navigateWith("", "", "");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        hideLocationFilters
          ? "mb-5 rounded-xl border bg-card p-1.5 sm:p-2 shadow-xs flex flex-row items-center gap-1.5 sm:gap-2 max-w-xl"
          : "mb-5 rounded-2xl border bg-card p-3 sm:p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center gap-2.5"
      }
    >
      {/* Left: Search input */}
      <div className="relative flex-1 min-w-0">
        <Search
          className={`text-muted-foreground absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
            hideLocationFilters ? "w-3.5 h-3.5" : "w-4 h-4"
          }`}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search colleges by name, city, or course..."
          aria-label="Search colleges"
          className={
            hideLocationFilters
              ? "w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              : "w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          }
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              navigateWith("", selectedState, selectedDistrict);
            }}
            aria-label="Clear search query"
            className="absolute right-2 top-1/2 -translate-y-1/2 !min-h-0 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Right side: State & District filters (optional) + Search button */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
        {!hideLocationFilters && availableStates.length > 0 && (
          <select
            aria-label="Filter colleges by state"
            value={selectedState}
            onChange={(e) => handleStateChange(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="">All States</option>
            {availableStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}

        {!hideLocationFilters && availableDistricts.length > 0 && (
          <select
            aria-label="Filter colleges by district"
            value={selectedDistrict}
            onChange={(e) => handleDistrictChange(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="">All Districts</option>
            {availableDistricts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        )}

        <button
          type="submit"
          disabled={pending}
          className={
            hideLocationFilters
              ? "!min-h-0 px-3.5 py-1.5 rounded-lg font-bold text-xs text-white bg-[#1a3068] hover:bg-[#152754] transition-colors cursor-pointer disabled:opacity-60 shrink-0"
              : "px-4 py-2 rounded-xl font-bold text-xs text-white bg-[#1a3068] hover:bg-[#152754] transition-colors cursor-pointer disabled:opacity-60"
          }
        >
          {pending ? "Searching…" : "Search"}
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className={
              hideLocationFilters
                ? "!min-h-0 px-2.5 py-1.5 rounded-lg border bg-background hover:bg-accent text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                : "px-3 py-2 rounded-xl border bg-background hover:bg-accent text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            }
          >
            Reset
          </button>
        )}
      </div>
    </form>
  );
}
