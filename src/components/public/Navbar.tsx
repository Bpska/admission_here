"use client";

import Link from "next/link";
import Image from "next/image";
import type { NavCategory } from "@/lib/navbar-items";
import type { PublicExamSummary } from "@/lib/public-site-data";
import { useState, useEffect, useRef } from "react";
import { 
  Search, 
  Compass, 
  BookOpen, 
  Layers, 
  Menu, 
  X,
  User,
  UserCheck,
  MoreVertical,
  Newspaper,
  ChevronRight,
  ChevronDown,
  Building2,
  GraduationCap,
  MapPin,
  ArrowRight
} from "lucide-react";
import { AiSearchCommandBar } from "../ai/AiSearchCommandBar";
import { portalDestination } from "@/lib/portal-navigation";
import { staffDisplayName } from "@/lib/staff-display";
import { adminPortalUrl } from "@/lib/app-ports";

export function Navbar({ categories = [], exams = [], account }: { categories?: NavCategory[]; exams?: PublicExamSummary[]; account?: { name: string; role: string; designation?: string | null; managedCollegeId?: string | null } | null }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [clientOrigin, setClientOrigin] = useState<string | undefined>(undefined);

  useEffect(() => {
    setClientOrigin(window.location.origin);
  }, []);

  const accountHref = account
    ? (() => {
        const dest = portalDestination(account.role, account.managedCollegeId);
        return dest.startsWith("/admin") || dest.startsWith("/partner")
          ? adminPortalUrl(dest, clientOrigin)
          : dest;
      })()
    : "/login?callbackUrl=%2Fstudent";
  const adminPortalLoginHref = adminPortalUrl("/login?callbackUrl=%2Fadmin", clientOrigin);

  // Active hover category for the stream bar
  const [activeCategoryKey, setActiveCategoryKey] = useState<string | null>(null);
  const [mobileOpenCategory, setMobileOpenCategory] = useState<string | null>(null);

  const activeCategory = categories.find((c) => c.key === activeCategoryKey);

  const navBarRef = useRef<HTMLDivElement>(null);
  const loginMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navBarRef.current && !navBarRef.current.contains(target)) {
        setActiveCategoryKey(null);
      }
      if (loginMenuRef.current && !loginMenuRef.current.contains(target)) {
        setLoginMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveCategoryKey(null);
        setLoginMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <>
      <header ref={navBarRef} className="sticky top-0 z-50 w-full shadow-md">
        {/* Top Header Row: Logo, Search, Action Buttons */}
        <div className="w-full bg-white border-b border-slate-200">
          <div className="w-full px-3 sm:px-5 lg:px-6 h-18 sm:h-20 flex items-center justify-between gap-4">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0 py-1">
              <Image
                src="/logo.png"
                alt="Admission Here Logo"
                width={260}
                height={65}
                className="h-12 sm:h-14 lg:h-[60px] w-auto object-contain transition-transform hover:scale-[1.02]"
                priority
              />
            </Link>

            {/* Global Search Bar (Center) */}
            <div className="hidden md:flex flex-1 max-w-xl mx-4">
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Search colleges and blogs"
                className="w-full flex items-center justify-between px-4 py-2 text-xs text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-full transition-all cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-slate-400" />
                  <span>Search colleges, courses and blog articles...</span>
                </div>
                <kbd className="px-2 py-0.5 text-[10px] bg-white border rounded text-slate-500 font-mono shadow-2xs">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* 3-Dot Login Menu */}
              <div ref={loginMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLoginMenuOpen((prev) => !prev)}
                  aria-label="Login options"
                  aria-expanded={loginMenuOpen}
                  aria-haspopup="menu"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    loginMenuOpen
                      ? "border-[#1a3068] bg-slate-100 text-[#1a3068]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-[#1a3068]"
                  }`}
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {loginMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    <Link
                      role="menuitem"
                      href={accountHref}
                      title={
                        account
                          ? `Signed in as ${staffDisplayName(account)}`
                          : "Sign in or create an account"
                      }
                      onClick={() => setLoginMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold text-[#1a3068] hover:bg-slate-100 transition-colors"
                    >
                      <User className="w-4 h-4 shrink-0" />
                      <span>
                        {account
                          ? account.role === "STUDENT"
                            ? "My account"
                            : "Dashboard"
                          : "User login"}
                      </span>
                    </Link>

                    {(!account || account.role !== "STUDENT") && (
                      <Link
                        role="menuitem"
                        href={adminPortalLoginHref}
                        onClick={() => setLoginMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-[#1a3068] hover:text-white transition-colors"
                      >
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>Admin</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Menu Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6 text-red-600" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Responsive Liquid Glass Search Bar */}
          <div className="md:hidden px-3 pb-3 pt-0.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search colleges, courses and blog articles"
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-100/75 hover:bg-slate-100/95 backdrop-blur-xl border border-white/90 shadow-[0_4px_20px_rgba(15,31,74,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] text-xs text-slate-600 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Search className="w-4 h-4 text-[#1a3068] shrink-0" />
                <span className="truncate font-medium">
                  Search colleges, courses &amp; blogs…
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/85 border border-slate-200/80 px-2.5 py-0.5 text-[10px] font-bold text-[#1a3068]">
                Search
              </span>
            </button>
          </div>
        </div>

        {/* Second Row: Collegedunia/Shiksha Style Dark Teal/Navy Stream Navigation Bar */}
        {categories.length > 0 && (
        <div
          className="relative hidden md:block w-full border-t border-teal-800"
          style={{ background: "#0b5858" }} // Deep Teal matching user screenshot
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center justify-center flex-wrap gap-1.5 sm:gap-2.5 lg:gap-5 py-1">
              {categories.map((cat) => {
                const isActive = activeCategoryKey === cat.key;
                return (
                  <div 
                    key={cat.key} 
                    className="relative"
                    onMouseEnter={() => setActiveCategoryKey(cat.key)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCategoryKey(isActive ? null : cat.key)}
                      className={`px-3.5 py-1.5 rounded-lg text-[12px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "bg-white/20 text-white shadow-xs"
                          : "text-white/95 hover:bg-white/12 hover:text-white"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isActive ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Mega Dropdown Menu Panel (Full Width Floating Container) */}
          {activeCategory && (
            <div
              className="absolute top-full left-0 right-0 bg-white border-b border-slate-200 shadow-2xl py-6 animate-in fade-in slide-in-from-top-1 duration-150 z-50 text-slate-800"
              onMouseLeave={() => setActiveCategoryKey(null)}
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#1F8040]" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
                      {activeCategory.label} Admissions &amp; College Directory 2027
                    </h3>
                  </div>
                  <Link
                    href={activeCategory.mainHref}
                    onClick={() => setActiveCategoryKey(null)}
                    className="text-xs font-bold text-[#0b5858] hover:underline flex items-center gap-1"
                  >
                    <span>View All {activeCategory.label} Colleges</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* 3-Column Structured Grid */}
                <div className="grid grid-cols-3 gap-8">
                  {activeCategory.columns.map((col, idx) => (
                    <div key={idx} data-navbar-section={`column_${idx + 1}`} className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-100">
                        {col.title}
                      </h4>
                      <ul className="space-y-2">
                        {col.items.map((item, itemIdx) => (
                          <li key={itemIdx}>
                            <Link
                              href={item.href}
                              onClick={() => setActiveCategoryKey(null)}
                              className="text-xs text-slate-700 hover:text-[#0b5858] hover:font-bold transition-colors flex items-center justify-between group"
                            >
                              <span className="group-hover:translate-x-0.5 transition-transform">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 bg-rose-100 text-rose-700 rounded-sm">
                                  {item.badge}
                                </span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Mobile Accordion Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 shadow-xl max-h-[80vh] overflow-y-auto">
            {categories.length > 0 && (
              <>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Academic Streams &amp; Programs
                </div>

                <div className="space-y-1">
              {categories.map((cat) => {
                const isOpen = mobileOpenCategory === cat.key;
                return (
                  <div key={cat.key} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setMobileOpenCategory(isOpen ? null : cat.key)}
                      className="w-full flex items-center justify-between p-3 text-left font-bold text-xs text-slate-800"
                    >
                      <span className="uppercase">{cat.label}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="p-3 pt-0 border-t border-slate-200 bg-white space-y-3">
                        {cat.columns.map((col, idx) => (
                          <div key={idx} data-navbar-section={`column_${idx + 1}`} className="space-y-1 pt-2">
                            <div className="text-[10px] font-bold text-slate-400 uppercase">
                              {col.title}
                            </div>
                            {col.items.map((sub, sIdx) => (
                              <Link
                                key={sIdx}
                                href={sub.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block py-1 text-xs text-slate-700 hover:text-[#0b5858] font-medium"
                              >
                                • {sub.label}
                              </Link>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
                </div>
              </>
            )}

            {/* Quick Links */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <Link href={accountHref} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 p-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold">
                <UserCheck className="w-4 h-4" />{account ? "My account" : "User login / Create account"}
              </Link>
              <Link
                href={adminPortalLoginHref}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
              >
                <UserCheck className="w-4 h-4 text-[#1a3068]" />
                <span>Admin Login Portal</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Search Command Bar Modal */}
      <AiSearchCommandBar open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
