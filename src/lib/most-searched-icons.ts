import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Coins,
  Compass,
  Flame,
  GraduationCap,
  IndianRupee,
  Landmark,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export const MOST_SEARCHED_ICON_OPTIONS: Array<{
  key: string;
  label: string;
  icon: LucideIcon;
  tone: string;
}> = [
  {
    key: "IndianRupee",
    label: "Rupee / Budget",
    icon: IndianRupee,
    tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    key: "Wallet",
    label: "Affordable / Wallet",
    icon: Wallet,
    tone: "border-teal-200 bg-teal-50 text-teal-700",
  },
  {
    key: "Coins",
    label: "Low Fees / Coins",
    icon: Coins,
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    key: "Award",
    label: "Scholarship / Award",
    icon: Award,
    tone: "border-blue-200 bg-blue-50 text-blue-700",
  },
  {
    key: "GraduationCap",
    label: "Degree / Lateral Entry",
    icon: GraduationCap,
    tone: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  {
    key: "BriefcaseBusiness",
    label: "MBA / Working Class",
    icon: BriefcaseBusiness,
    tone: "border-violet-200 bg-violet-50 text-violet-700",
  },
  {
    key: "BookOpen",
    label: "Courses & Programs",
    icon: BookOpen,
    tone: "border-sky-200 bg-sky-50 text-sky-700",
  },
  {
    key: "Building2",
    label: "Campus / University",
    icon: Building2,
    tone: "border-slate-200 bg-slate-100 text-slate-700",
  },
  {
    key: "Landmark",
    label: "Govt / Aided",
    icon: Landmark,
    tone: "border-cyan-200 bg-cyan-50 text-cyan-700",
  },
  {
    key: "ShieldCheck",
    label: "Verified / Approved",
    icon: ShieldCheck,
    tone: "border-green-200 bg-green-50 text-green-700",
  },
  {
    key: "Users",
    label: "Student Special",
    icon: Users,
    tone: "border-orange-200 bg-orange-50 text-orange-700",
  },
  {
    key: "Compass",
    label: "Discovery",
    icon: Compass,
    tone: "border-purple-200 bg-purple-50 text-purple-700",
  },
  {
    key: "Sparkles",
    label: "Featured / Special",
    icon: Sparkles,
    tone: "border-rose-200 bg-rose-50 text-rose-700",
  },
  {
    key: "Flame",
    label: "Trending",
    icon: Flame,
    tone: "border-red-200 bg-red-50 text-red-700",
  },
];

export function getMostSearchedIconMeta(iconKey: string) {
  return (
    MOST_SEARCHED_ICON_OPTIONS.find((item) => item.key === iconKey) ||
    MOST_SEARCHED_ICON_OPTIONS[4]
  );
}
