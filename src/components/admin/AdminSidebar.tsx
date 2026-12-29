"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { publicPortalUrl } from "@/lib/app-ports";
import { 
  LayoutDashboard, 
  Building2, 
  BookOpen, 
  FileText, 
  MessageSquare, 
  Users, 
  Globe2, 
  LogOut, 
  Contact2,
  UserCog,
  ShieldCheck,
  CheckSquare,
  MailCheck,
  Images,
  Flame,
  Layers,
  Award,
  ExternalLink,
  X
} from "lucide-react";

export type StaffPermission = 
  | "dashboard"
  | "colleges"
  | "exams"
  | "blogs"
  | "reviews"
  | "leads"
  | "seo-geo"
  | "users"
  | "staff"
  | "approvals"
  | "all";

const navItems = [
  { label: "Dashboard",          href: "/admin",              icon: LayoutDashboard, permission: "dashboard"  as const },
  { label: "Colleges Directory", href: "/admin/colleges",     icon: Building2,        permission: "colleges"   as const },
  { label: "Top Odisha Colleges", href: "/admin/top-colleges", icon: Award,          permission: "colleges"   as const },
  { label: "Most Searched Cards", href: "/admin/most-searched", icon: Flame,        permission: "colleges"   as const },
  { label: "Discipline Card Order", href: "/admin/discipline-cards", icon: Layers,  permission: "colleges"   as const },
  { label: "Course Catalog", href: "/admin/courses", icon: BookOpen, permission: "colleges" as const },
  { label: "Staff Approvals",    href: "/admin/approvals",    icon: CheckSquare,      permission: "colleges"   as const },
  { label: "Enquiries Desk",     href: "/admin/enquiries",    icon: MailCheck,        permission: "leads"      as const },
  { label: "B2B Student Leads",  href: "/admin/leads",        icon: Contact2,         permission: "leads"      as const },
  { label: "Entrance Exams",     href: "/admin/exams",        icon: BookOpen,         permission: "exams"      as const },
  { label: "Blogs", href: "/admin/blogs", icon: FileText, permission: "blogs" as const },
  { label: "Blogs",       href: "/admin/staff-blogs",  icon: FileText,         permission: "blogs-staff" as any },
  { label: "Review Moderation",  href: "/admin/reviews",      icon: MessageSquare,    permission: "reviews"    as const },
  { label: "Hero Slider",        href: "/admin/hero-slider",  icon: Images,           permission: "all"        as const },
  { label: "SEO & GEO Engine",   href: "/admin/seo-geo",      icon: Globe2,           permission: "seo-geo"    as const },
  { label: "User & Role Access", href: "/admin/users",        icon: Users,            permission: "users"      as const },
  { label: "Staff Management",   href: "/admin/staff",        icon: UserCog,          permission: "all"        as const },
];

interface AdminSidebarProps {
  role?: "SUPER_ADMIN" | "STAFF" | string;
  permissions?: string[];
  userName?: string;
  userEmail?: string;
  userDesignation?: string | null;
  onClose?: () => void;
  onNavigate?: () => void;
}

export function AdminSidebar({
  role = "SUPER_ADMIN",
  permissions = [],
  userName = "Super Administrator",
  userEmail = "superadmin@admissionhere.in",
  userDesignation,
  onClose,
  onNavigate,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const visibleItems = navItems.filter((item) => {
    if (role === "SUPER_ADMIN") {
      // Super admin sees full Editorial Blog CMS, not "My Blog Desk"
      return item.permission !== "blogs-staff";
    }
    if (item.permission === "all" || item.permission === "blogs-staff") return false;
    if (item.permission === "dashboard") return true;
    // STAFF: show "My Blog Desk" if they have blogs permission (as a separate entry)
    return permissions.includes(item.permission);
  });

  // If STAFF has blogs permission, inject "My Blog Desk" instead of the full CMS link
  const blogsDeskItem =
    role !== "SUPER_ADMIN" && permissions.includes("blogs")
      ? { label: "Blogs", href: "/admin/staff-blogs", icon: FileText, permission: "blogs-staff" as any }
      : null;

  const [clientOrigin, setClientOrigin] = useState<string | undefined>(undefined);
  useEffect(() => {
    setClientOrigin(window.location.origin);
  }, []);
  const liveSiteHref = publicPortalUrl("/", clientOrigin);

  return (
    <aside
      aria-label="Admin sidebar"
      className="w-full h-full flex flex-col justify-between shrink-0 overflow-y-auto overscroll-contain"
      style={{ background: "linear-gradient(180deg, #0f1f4a 0%, #1a3068 100%)" }}
    >
      <div className="space-y-4 pt-4">
        {/* Brand and sidebar close control */}
        <div className="flex items-center justify-between px-4 pb-2 border-b border-white/10">
          <Link
            href="/admin"
            onClick={onNavigate}
            className="flex items-center gap-2"
          >
            <div className="bg-white rounded-lg p-1.5">
              <Image
                src="/logo.png"
                alt="Admission Here"
                width={120}
                height={34}
                className="h-7 w-auto object-contain"
              />
            </div>
          </Link>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Role Badge */}
        <div className="px-4">
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full"
            style={{ background: "rgba(31,128,64,0.25)", color: "#6ee7a8" }}
          >
            <ShieldCheck className="w-3 h-3" />
            {role === "SUPER_ADMIN" ? "SUPER ADMIN" : role === "AUTHOR" ? "AUTHOR" : "STAFF"}
          </span>
        </div>

        {/* Navigation */}
        <nav className="px-3 space-y-0.5">
          {(blogsDeskItem
            ? [...visibleItems.filter((i) => i.permission !== "blogs"), blogsDeskItem]
            : visibleItems
          ).map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-sky-400/20 text-sky-100 ring-1 ring-inset ring-sky-300/30"
                    : "text-blue-200/80 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-sky-100 shrink-0 bg-sky-400/20 ring-1 ring-sky-300/25"
          >
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-white text-xs truncate">{userName}</p>
            {userDesignation && <p className="break-words text-[10px] text-blue-200">{userDesignation}</p>}
            <p className="text-[10px] text-blue-300 truncate">{userEmail}</p>
          </div>
        </div>
        <a
          href={liveSiteHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-xs text-sky-200 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="w-4 h-4" />
          <span>View Landing Site</span>
        </a>
        <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-xs text-blue-200 hover:bg-white/10 hover:text-white">
          <LogOut className="w-4 h-4" />Sign out
        </button>
      </div>
    </aside>
  );
}
