"use client";

import { useMemo, useState } from "react";
import { Building2, Search, X } from "lucide-react";
import { collegeOwnershipLabel } from "@/lib/college-ownership";
import { AdminCollegeActions } from "@/app/(admin)/admin/colleges/AdminCollegeActions";
import { CollegeBulkSelection, CollegeSelectionCheckbox } from "@/components/admin/CollegeBulkSelection";

export interface AdminCollegeRow {
  id: string;
  name: string;
  shortName: string | null;
  slug: string;
  logoUrl: string | null;
  city: string;
  district: string | null;
  state: string;
  ownershipType: string;
  isPublished: boolean;
  _count: {
    courses: number;
    leads: number;
    reviews: number;
  };
}

interface AdminCollegesDirectoryProps {
  colleges: AdminCollegeRow[];
  isSuperAdmin: boolean;
  initialQuery?: string;
}

function effectiveDistrict(college: Pick<AdminCollegeRow, "district" | "city">): string {
  return (college.district?.trim() || college.city?.trim() || "");
}

export function AdminCollegesDirectory({
  colleges,
  isSuperAdmin,
  initialQuery = "",
}: AdminCollegesDirectoryProps) {
  const [query, setQuery] = useState(initialQuery);
  const [stateFilter, setStateFilter] = useState<string>("ALL");
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");

  const availableStates = useMemo(
    () => Array.from(new Set(colleges.map((c) => c.state.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [colleges],
  );

  const availableDistricts = useMemo(() => {
    const source = stateFilter === "ALL" ? colleges : colleges.filter((c) => c.state.trim() === stateFilter);
    return Array.from(new Set(source.map(effectiveDistrict).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }, [colleges, stateFilter]);

  const handleStateChange = (nextState: string) => {
    setStateFilter(nextState);
    if (districtFilter !== "ALL") {
      const nextSource = nextState === "ALL" ? colleges : colleges.filter((c) => c.state.trim() === nextState);
      const validDistricts = new Set(nextSource.map(effectiveDistrict).filter(Boolean));
      if (!validDistricts.has(districtFilter)) {
        setDistrictFilter("ALL");
      }
    }
  };

  const filteredColleges = useMemo(() => {
    const term = query.trim().toLowerCase();
    return colleges.filter((c) => {
      if (stateFilter !== "ALL" && c.state.trim() !== stateFilter) return false;
      if (districtFilter !== "ALL" && effectiveDistrict(c) !== districtFilter) return false;
      if (!term) return true;
      return (
        c.name.toLowerCase().includes(term) ||
        (c.shortName && c.shortName.toLowerCase().includes(term)) ||
        c.slug.toLowerCase().includes(term) ||
        c.city.toLowerCase().includes(term) ||
        (c.district && c.district.toLowerCase().includes(term)) ||
        c.state.toLowerCase().includes(term)
      );
    });
  }, [colleges, query, stateFilter, districtFilter]);

  const hasActiveFilter =
    query.trim().length > 0 || stateFilter !== "ALL" || districtFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setStateFilter("ALL");
    setDistrictFilter("ALL");
  };

  return (
    <div className="bg-card border rounded-2xl overflow-hidden shadow-xs">
      {/* Search & Filter Bar */}
      <div className="p-4 border-b bg-muted/20 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search existing colleges by name, short name, slug, city, district, or state..."
            aria-label="Search existing colleges"
            className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Filter colleges by state"
            value={stateFilter}
            onChange={(e) => handleStateChange(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="ALL">All States</option>
            {availableStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter colleges by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="ALL">All Districts</option>
            {availableDistricts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-2 text-xs font-semibold rounded-xl border bg-background hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <CollegeBulkSelection ids={filteredColleges.map((college) => college.id)} enabled={isSuperAdmin}>
        <div className="p-4 border-b bg-muted/10 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{filteredColleges.length}</strong>
            {hasActiveFilter ? ` of ${colleges.length}` : ""} onboarded institutions
          </span>
          <span className="text-[11px]">
            Click <strong>Edit</strong> to configure fees, hostel, gallery, and SEO tags
          </span>
        </div>

        {/* Mobile List */}
        <div className="divide-y md:hidden">
          {filteredColleges.length === 0 && (
            <div className="p-6 text-sm text-muted-foreground space-y-2">
              <p>
                {hasActiveFilter
                  ? "No existing colleges match your search or location filter."
                  : "No college profiles available."}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-primary underline cursor-pointer"
                >
                  Clear search &amp; filters
                </button>
              )}
            </div>
          )}
          {filteredColleges.map((college) => (
            <article key={college.id} className="space-y-4 p-4">
              <div className="flex items-start gap-3">
                {isSuperAdmin && <CollegeSelectionCheckbox id={college.id} name={college.name} />}
                {college.logoUrl ? (
                  <img src={college.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg border bg-white p-1 object-contain" />
                ) : (
                  <Building2 className="h-9 w-9 shrink-0 rounded-lg bg-muted p-2" />
                )}
                <div className="min-w-0 space-y-1">
                  <h2 className="break-words text-sm font-bold">{college.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {[college.city, college.district && college.district !== college.city ? college.district : null, college.state]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`rounded-md px-2 py-1 text-[10px] font-bold ${
                    college.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {college.isPublished ? "PUBLISHED" : "DRAFT"}
                </span>
                <span>{college._count.courses} programmes</span>
                <span className="text-muted-foreground">·</span>
                <span>{college._count.leads} leads</span>
              </div>
              <div className="border-t pt-3">
                <AdminCollegeActions
                  collegeId={college.id}
                  collegeSlug={college.slug}
                  collegeName={college.name}
                  isPublished={college.isPublished}
                />
              </div>
            </article>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto touch-scroll">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b font-bold text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                {isSuperAdmin && (
                  <th className="p-4">
                    <span className="sr-only">Select college</span>
                  </th>
                )}
                <th className="p-4">College Name &amp; Slug</th>
                <th className="p-4">Location</th>
                <th className="p-4">Ownership</th>
                <th className="p-4">Programs</th>
                <th className="p-4">Leads</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-foreground">
              {filteredColleges.length === 0 && (
                <tr>
                  <td colSpan={isSuperAdmin ? 8 : 7} className="p-6 text-sm text-muted-foreground">
                    {hasActiveFilter ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>No existing colleges match your search or location filter.</span>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="text-xs font-semibold text-primary underline cursor-pointer"
                        >
                          Clear search &amp; filters
                        </button>
                      </div>
                    ) : isSuperAdmin ? (
                      "No college profiles have been created yet."
                    ) : (
                      "No colleges are assigned to you yet. You can submit a new college now; it will appear in this directory after admin approval."
                    )}
                  </td>
                </tr>
              )}
              {filteredColleges.map((c) => (
                <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                  {isSuperAdmin && (
                    <td className="p-4">
                      <CollegeSelectionCheckbox id={c.id} name={c.name} />
                    </td>
                  )}
                  <td className="p-4 max-w-xs">
                    <div className="flex items-center gap-2.5">
                      {c.logoUrl ? (
                        <img
                          src={c.logoUrl}
                          alt=""
                          className="w-8 h-8 rounded-lg object-contain border bg-white p-0.5 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-foreground truncate" title={c.name}>
                          {c.name}
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono block truncate">
                          /colleges/{c.slug}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {[c.city, c.district && c.district !== c.city ? c.district : null, c.state]
                      .filter(Boolean)
                      .join(", ")}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    <span className="text-[11px] font-medium text-foreground">
                      {collegeOwnershipLabel(c.ownershipType)}
                    </span>
                  </td>

                  <td className="p-4 font-semibold whitespace-nowrap">{c._count.courses} courses</td>

                  <td className="p-4 font-bold text-blue-600 whitespace-nowrap">{c._count.leads} leads</td>

                  <td className="p-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {c.isPublished ? "PUBLISHED" : "DRAFT"}
                    </span>
                  </td>

                  <td className="p-4 text-right">
                    <AdminCollegeActions
                      collegeId={c.id}
                      collegeSlug={c.slug}
                      collegeName={c.name}
                      isPublished={c.isPublished}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollegeBulkSelection>
    </div>
  );
}
