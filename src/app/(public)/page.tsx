import { getBlogStats } from "@/lib/blog-analytics";
import { publishDueScheduledBlogs } from "@/lib/blog-schedule";
import { getPublicHeroSliderData } from "@/lib/hero-slider";
import { getPublicMostSearchedCards } from "@/lib/most-searched";
import { getMostSearchedIconMeta } from "@/lib/most-searched-icons";
import { getOrderedDisciplinesForHome, RANK_PREDICTOR_KEY } from "@/lib/academic-disciplines";
import { getPublicOdishaSpotlightColleges } from "@/lib/homepage-spotlight";
import { getLiveSeoDirectoryPages } from "@/lib/seo-directory";
import { generateOrganizationJsonLd } from "@/lib/seo/json-ld";
import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { CollegeCard } from "@/components/public/CollegeCard";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { HeroSection } from "@/components/public/HeroSection";
import { AcademicDisciplineList, type DisciplineRow } from "@/components/public/AcademicDisciplineList";
import { LatestArticlesSection } from "@/components/public/LatestArticlesSection";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import { 
  Sparkles, 
  Search, 
  Compass, 
  Award, 
  BookOpen, 
  TrendingUp, 
  ChevronRight, 
  Layers,
  ArrowRight,
  ShieldCheck,
  Building2,
  Users,
  Cog,
  BriefcaseBusiness,
  Stethoscope,
  Calculator,
  MessageSquare,
  CheckCircle2,
  FileText,
  BadgeCheck,
  Star,
  MapPin,
  Flame
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = constructSeoMetadata({
  title: "Top Colleges, Cutoffs, Admissions & AI Counselor Platform",
  description:
    "Explore top verified Indian universities, compare fees and NIRF rankings, calculate your admission chances with official JoSAA/NEET cutoffs, and consult our 24/7 AI Counselor.",
  canonicalPath: "/",
});

export default async function HomePage() {
  await publishDueScheduledBlogs();
  const [orderedDisciplines, heroSlider, mostSearchedCards, odishaColleges, liveSeoPages] = await Promise.all([
    getOrderedDisciplinesForHome(),
    getPublicHeroSliderData(),
    getPublicMostSearchedCards(),
    getPublicOdishaSpotlightColleges(),
    getLiveSeoDirectoryPages(),
  ]);

  // Fetch National Top Colleges
  const colleges = await db.college.findMany({
    where: { isPublished: true },
    orderBy: [{ nirfRank: "asc" }, { ratingOverall: "desc" }],
    take: 6,
    include: {
      courses: {
        include: { course: true },
        take: 1,
      },
      placements: {
        take: 1,
        orderBy: { batchYear: "desc" },
      },
    },
  });

  // Fetch National Entrance Exams
  const entranceExams = await db.exam.findMany({
    orderBy: { examDate: "asc" },
    take: 6,
  });

  // Fetch live and featured blogs
  const blogs = await db.blogPost.findMany({
    where: { status: "PUBLISHED", showOnWebsiteBlog: true },
    orderBy: { publishedAt: "desc" },
    take: 5,
    include: { author: { select: { name: true, designation: true } } },
  });

  const blogStats = await getBlogStats(blogs.map(post => post.id));

  const siteOrigin = (process.env.NEXT_PUBLIC_APP_URL || "https://admissionhere.in").replace(/\/+$/, "");
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Admission Here",
    url: siteOrigin,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteOrigin}/colleges?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <JsonLdScript data={websiteSchema} />
      <JsonLdScript data={generateOrganizationJsonLd()} />

      {/* Hero Section with Admin-Controlled Sliding Background & Popular Colleges */}
      <HeroSection
        slides={heroSlider.slides}
        intervalSeconds={heroSlider.intervalSeconds}
        popularItems={
          heroSlider.popularColleges.length > 0
            ? heroSlider.popularColleges.map((c) => ({
                label: c.label,
                href: `/college/${c.slug}`,
              }))
            : colleges.slice(0, 5).map((c) => ({
                label: c.shortName || c.name,
                href: `/college/${c.slug}`,
              }))
        }
      />

      {/* Odisha Spotlight: Top Colleges & Universities (directly after HeroSection) */}
      {odishaColleges.length > 0 && (
      <section className="py-7 sm:py-20 bg-gradient-to-b from-blue-50/60 via-white to-slate-50/50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 mb-4 sm:mb-10">
            <div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-[#1a3068] bg-blue-100/70 border border-blue-200 mb-1 sm:mb-2">
                <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#C41E1E]" />
                <span>Odisha Higher Education Spotlight 2027</span>
              </div>
              <h2 className="text-base sm:text-4xl font-extrabold sm:font-black text-slate-900 tracking-tight leading-snug">
                Top Colleges &amp; Universities in Odisha
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-600 mt-0.5 sm:mt-1 max-w-2xl leading-snug">
                Published institutions in Odisha with recorded fees, placements, and cutoff data.
              </p>
            </div>
            <Link
              href="/colleges?state=Odisha"
              className="px-3 py-1.5 sm:px-5 sm:py-2.5 rounded-lg sm:rounded-xl border border-[#1a3068] bg-[#1a3068] text-white hover:bg-[#152754] text-[11px] sm:text-xs font-bold transition-all shadow-sm inline-flex items-center gap-1.5 sm:gap-2 self-start sm:self-auto cursor-pointer"
            >
              <span>View All Odisha Colleges</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {odishaColleges.map((c) => (
              <CollegeCard
                key={c.id}
                compactMobile
                hideCompareShowRating
                customRating={c.spotlightRating}
                college={{
                  id: c.id,
                  slug: c.slug,
                  name: c.name,
                  shortName: c.shortName,
                  logoUrl: c.logoUrl,
                  coverImageUrl: c.coverImageUrl,
                  brochurePdfUrl: c.brochurePdfUrl,
                  city: c.city,
                  state: c.state,
                  estYear: c.estYear,
                  ownershipType: c.ownershipType,
                  naacGrade: c.naacGrade,
                  nirfRank: c.nirfRank,
                  ratingOverall: c.ratingOverall,
                  reviewCount: c.reviewCount,
                  featuredCourse: c.courses[0]
                    ? {
                        degree: c.courses[0].course.degree,
                        specialization: c.courses[0].specialization,
                        totalFeesInr: c.courses[0].totalFeesInr,
                      }
                    : null,
                  latestPlacement: c.placements[0] || null,
                }}
              />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Most Searched Colleges (Admin-controlled curated cards) */}
      {mostSearchedCards.length > 0 && (
      <section className="py-7 sm:py-20 border-b bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 mb-4 sm:mb-10">
            <div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-orange-700 bg-orange-50 border border-orange-200 mb-1 sm:mb-2">
                <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-600" />
                <span>Trending Student Categories</span>
              </div>
              <h2 className="text-base sm:text-4xl font-extrabold sm:font-black text-foreground tracking-tight leading-snug">
                Most Searched Colleges
              </h2>
              <p className="text-[11px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 max-w-2xl leading-snug">
                Explore curated institutions by budget, scholarship programs, lateral entry, and flexible study tracks.
              </p>
            </div>
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm text-primary font-bold hover:underline"
            >
              <span>View All Colleges</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
            {mostSearchedCards.map((card) => {
              const iconMeta = getMostSearchedIconMeta(card.icon);
              const Icon = iconMeta.icon;
              return (
                <Link
                  key={card.id}
                  href={`/colleges?collection=${encodeURIComponent(card.slug)}`}
                  className="group relative bg-card hover:bg-card/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(15,31,74,0.05)] sm:shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden hover:-translate-y-0.5 sm:hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div
                        aria-hidden="true"
                        className={`flex h-7 w-7 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border ${iconMeta.tone}`}
                      >
                        <Icon className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={1.75} />
                      </div>
                      <h3 className="font-bold sm:font-extrabold text-[11px] sm:text-base text-foreground group-hover:text-primary transition-colors leading-tight line-clamp-2 min-w-0">
                        {card.title}
                      </h3>
                    </div>

                    <p className="text-[10px] sm:text-xs text-muted-foreground leading-snug sm:leading-relaxed line-clamp-2 mt-1.5 sm:mt-2.5">
                      {card.description}
                    </p>
                  </div>

                  <div className="pt-1.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800 mt-2 sm:mt-3.5 flex items-center justify-between text-[10px] sm:text-xs font-bold text-primary">
                    <span>Explore Colleges</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-1 transition-transform shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Academic Discipline Cards */}
      <section className="py-7 sm:py-20 border-b bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 sm:mb-10 gap-2 sm:gap-3">
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-primary mb-0.5 sm:mb-1">
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Programmatic Directories</span>
              </div>
              <h2 className="text-base sm:text-3xl font-extrabold sm:font-black text-foreground tracking-tight leading-snug">
                Explore by Academic Discipline
              </h2>
              <p className="text-[11px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 leading-snug">
                Curated catalogs of verified institutions, entrance exams, and fee structures
              </p>
            </div>
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm text-primary font-bold hover:underline"
            >
              <span>View All Streams</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>

          {(() => {
            const resolveStreamMeta = (
              stream: string,
            ): {
              code: string;
              desc: string;
              href: string;
              iconName: DisciplineRow["iconName"];
              iconTone: string;
              badge: string;
            } => {
              const lower = stream.toLowerCase();
              if (lower === "engineering" || lower.includes("engineering") || lower.includes("polytechnic") || lower.includes("diploma")) {
                return {
                  code: lower.includes("science") ? "B.Tech / B.Sc / Integrated" : "B.Tech / B.E / M.Tech / Diploma",
                  desc: `Published ${stream} institutions, branches & tuition structures`,
                  href: lower === "engineering" ? "/colleges/b-tech" : `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "cog",
                  iconTone: "border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300",
                  badge: stream,
                };
              }
              if (lower.includes("management") || lower.includes("mba") || lower.includes("bba") || lower.includes("commerce") || lower.includes("business")) {
                return {
                  code: "MBA / PGDM / BBA",
                  desc: `Published ${stream} institutes & business programs`,
                  href: lower === "management" ? "/colleges/mba" : `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "briefcase",
                  iconTone: "border-violet-100 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-300",
                  badge: stream,
                };
              }
              if (lower.includes("nursing") || lower.includes("gnm") || lower.includes("anm")) {
                return {
                  code: "B.Sc Nursing / GNM / ANM",
                  desc: "Published Nursing schools & clinical training colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "heart-pulse",
                  iconTone: "border-rose-100 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300",
                  badge: stream,
                };
              }
              if (lower.includes("pharm")) {
                return {
                  code: "B.Pharm / D.Pharm / M.Pharm",
                  desc: "Published Pharmacy colleges & pharmaceutical sciences",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "pill",
                  iconTone: "border-teal-100 bg-teal-50 text-teal-700 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300",
                  badge: stream,
                };
              }
              if (lower.includes("allied") || lower.includes("paramedical") || lower.includes("physio") || lower.includes("health")) {
                return {
                  code: "DMLT / BMLT / BPT / Allied Health",
                  desc: "Published Allied Health & Paramedical institutes",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "activity",
                  iconTone: "border-cyan-100 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-300",
                  badge: stream,
                };
              }
              if (lower.includes("medical") || lower.includes("mbbs") || lower.includes("dental") || lower.includes("ayush")) {
                return {
                  code: "MBBS / BDS / MD",
                  desc: "Published Medical & Dental colleges",
                  href: lower === "medical" ? "/colleges/mbbs" : `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "stethoscope",
                  iconTone: "border-emerald-100 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300",
                  badge: stream,
                };
              }
              if (lower.includes("computer") || lower.includes("bca") || lower.includes("mca") || lower.includes("it")) {
                return {
                  code: "BCA / MCA / IT",
                  desc: "Published Computer Applications & software colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "laptop",
                  iconTone: "border-indigo-100 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300",
                  badge: stream,
                };
              }
              if (lower.includes("science") || lower.includes("biotech")) {
                return {
                  code: "B.Sc / M.Sc / Research",
                  desc: "Published Science & applied research colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "flask",
                  iconTone: "border-sky-100 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300",
                  badge: stream,
                };
              }
              if (lower.includes("arch")) {
                return {
                  code: "B.Arch / M.Arch / Planning",
                  desc: "Published Architecture & urban design institutes",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "compass",
                  iconTone: "border-amber-100 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300",
                  badge: stream,
                };
              }
              if (lower.includes("law") || lower.includes("legal")) {
                return {
                  code: "BA LLB / LLB / LLM",
                  desc: "Published Law schools & legal studies colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "scale",
                  iconTone: "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
                  badge: stream,
                };
              }
              if (lower.includes("design") || lower.includes("fashion") || lower.includes("media")) {
                return {
                  code: "B.Des / M.Des / Design",
                  desc: "Published Design, fashion & creative arts colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "palette",
                  iconTone: "border-fuchsia-100 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-900 dark:bg-fuchsia-950/50 dark:text-fuchsia-300",
                  badge: stream,
                };
              }
              if (lower.includes("agri")) {
                return {
                  code: "B.Sc Agriculture / Forestry",
                  desc: "Published Agriculture & allied sciences colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "sprout",
                  iconTone: "border-lime-100 bg-lime-50 text-lime-700 dark:border-lime-900 dark:bg-lime-950/50 dark:text-lime-300",
                  badge: stream,
                };
              }
              if (lower.includes("hotel") || lower.includes("hospitality") || lower.includes("tourism")) {
                return {
                  code: "BHM / Hospitality & Tourism",
                  desc: "Published Hotel Management & hospitality institutes",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "utensils",
                  iconTone: "border-orange-100 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-300",
                  badge: stream,
                };
              }
              if (lower.includes("edu") || lower.includes("b.ed") || lower.includes("teaching")) {
                return {
                  code: "B.Ed / M.Ed / Education",
                  desc: "Published Teacher Education & training colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "graduation",
                  iconTone: "border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300",
                  badge: stream,
                };
              }
              if (lower.includes("arts") || lower.includes("humanit") || lower.includes("journal")) {
                return {
                  code: "BA / MA / Humanities",
                  desc: "Published Arts, Humanities & Social Sciences colleges",
                  href: `/colleges?stream=${encodeURIComponent(stream)}`,
                  iconName: "pen",
                  iconTone: "border-orange-100 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-300",
                  badge: stream,
                };
              }
              return {
                code: stream,
                desc: `Published ${stream} colleges and programs`,
                href: `/colleges?stream=${encodeURIComponent(stream)}`,
                iconName: "graduation",
                iconTone: "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
                badge: stream,
              };
            };

            const cards: DisciplineRow[] = orderedDisciplines
              .flatMap((item) => {
                if (item.key === RANK_PREDICTOR_KEY) {
                  if (entranceExams.length === 0) return [];
                  return [{
                    title: "Rank Predictor",
                    code: "Score-to-College Engine",
                    desc: "Calculate cutoff probabilities based on category, state quota & rank",
                    href: `/college-predictor/${entranceExams[0].slug}`,
                    iconName: "calculator" as const,
                    iconTone: "border-amber-100 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300",
                    badge: "Predictor",
                  }];
                }

                const stream = item.key;
                const meta = resolveStreamMeta(stream);
                return [{
                  title: stream,
                  code: meta.code,
                  desc: meta.desc,
                  href: meta.href,
                  iconName: meta.iconName,
                  iconTone: meta.iconTone,
                  badge: meta.badge,
                }];
              });

            if (cards.length === 0) {
              return <p className="text-sm text-muted-foreground">No academic disciplines or exams have been added yet.</p>;
            }

            return <AcademicDisciplineList items={cards} />;
          })()}
        </div>
      </section>

      {/* National Entrance Examinations Master Hub */}
      <section className="py-7 sm:py-20 border-b bg-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 mb-4 sm:mb-10">
            <div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 mb-1 sm:mb-2">
                <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                <span>Admissions 2027 Examination Desk</span>
              </div>
              <h2 className="text-base sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
                Top National Entrance Exams
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5 sm:mt-1 leading-snug">
                Check official dates, application deadlines, syllabus patterns, and college cutoffs.
              </p>
            </div>
            {entranceExams.length > 0 && (
              <Link
                href={`/exams/${entranceExams[0].slug}`}
                className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl border border-slate-300 text-[11px] sm:text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1 sm:gap-1.5 self-start sm:self-auto"
              >
                <span>Explore Exams</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {entranceExams.length === 0 && <p className="text-sm text-muted-foreground col-span-full">Exam details will appear here once added.</p>}
            {entranceExams.map((exam) => {
              const pattern = (exam.patternJson as Record<string, unknown> | null) || {};
              const shortLabel =
                (typeof pattern.shortName === "string" && pattern.shortName.trim()) ||
                exam.slug
                  .split("-")
                  .map((w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
                  .join(" ");

              return (
                <Link
                  key={exam.id}
                  href={`/exams/${exam.slug}`}
                  className="group px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl border border-slate-200 bg-white hover:border-[#1a3068]/50 hover:shadow-md transition-all duration-200 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <div
                      aria-hidden="true"
                      className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700"
                    >
                      <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[#1a3068] transition-colors truncate">
                      {shortLabel}
                    </h3>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1a3068] group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Editorial Blog & Live Exam Updates */}
      <LatestArticlesSection articles={blogs.map(post => ({ ...post, viewCount: blogStats.perPost[post.id]?.views || 0 }))} />

      {/* Top Ranked Verified Colleges (after Blog Section) */}
      <section className="py-7 sm:py-20 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 mb-4 sm:mb-10">
            <div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 mb-1 sm:mb-2">
                <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
                <span>Rankings &amp; Accreditations</span>
              </div>
              <h2 className="text-base sm:text-4xl font-extrabold sm:font-black text-foreground tracking-tight leading-snug">
                Top Ranked Universities in India
              </h2>
              <p className="text-[11px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 max-w-2xl leading-snug">
                Verified institutions with authentic tuition costs, placement records, and accreditation badges.
              </p>
            </div>
            <Link
              href="/colleges"
              className="px-3 py-1.5 sm:px-5 sm:py-2.5 rounded-lg sm:rounded-xl border border-slate-300 dark:border-slate-700 bg-background hover:bg-accent text-[11px] sm:text-xs font-bold text-foreground transition-all shadow-xs inline-flex items-center gap-1.5 sm:gap-2 self-start sm:self-auto"
            >
              <span>Explore All Colleges</span>
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {colleges.length === 0 && <p className="text-sm text-muted-foreground">No colleges have been published yet.</p>}
            {colleges.map((c) => (
              <CollegeCard
                key={c.id}
                compactMobile
                hideCompareShowRating
                college={{
                  id: c.id,
                  slug: c.slug,
                  name: c.name,
                  shortName: c.shortName,
                  logoUrl: c.logoUrl,
                  coverImageUrl: c.coverImageUrl,
                  brochurePdfUrl: c.brochurePdfUrl,
                  city: c.city,
                  state: c.state,
                  estYear: c.estYear,
                  ownershipType: c.ownershipType,
                  naacGrade: c.naacGrade,
                  nirfRank: c.nirfRank,
                  ratingOverall: c.ratingOverall,
                  reviewCount: c.reviewCount,
                  featuredCourse: c.courses[0]
                    ? {
                        degree: c.courses[0].course.degree,
                        specialization: c.courses[0].specialization,
                        totalFeesInr: c.courses[0].totalFeesInr,
                      }
                    : null,
                  latestPlacement: c.placements[0] || null,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Explore Colleges by State & City (Live SEO Internal Links Hub) */}
      {liveSeoPages.length > 0 && (
        <section className="py-7 sm:py-14 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-5">
            <div>
              <h2 className="text-base sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Explore Colleges by State, City &amp; Course
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-600 mt-0.5">
                Direct directories for Odisha, Bihar, and Jharkhand with fees, approvals, and admission steps.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {liveSeoPages
                  .filter((p) => p.kind === "state" || p.kind === "place")
                  .map((p) => (
                    <Link
                      key={p.href}
                      href={p.href}
                      className="px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50/70 text-[#1a3068] hover:bg-[#1a3068] hover:text-white text-[11px] sm:text-xs font-bold transition-colors"
                    >
                      {p.label} ({p.count})
                    </Link>
                  ))}
              </div>

              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {liveSeoPages
                  .filter((p) => p.kind === "state-course" || p.kind === "place-course")
                  .slice(0, 24)
                  .map((p) => (
                    <Link
                      key={p.href}
                      href={p.href}
                      className="px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#1a3068] hover:text-[#1a3068] text-[10px] sm:text-xs font-semibold transition-colors"
                    >
                      {p.label}
                    </Link>
                  ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Admission Here Section (last section after Top Ranked Universities in India) */}
      <section className="py-7 sm:py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="text-left sm:text-center max-w-3xl sm:mx-auto space-y-1 sm:space-y-2 mb-4 sm:mb-12">
            <h2 className="text-base sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Why Students &amp; Parents Trust Admission Here
            </h2>
            <p className="text-[11px] sm:text-sm text-slate-600 leading-snug">
              Direct, verified information designed to help you make informed higher education decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
            <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-[0_2px_8px_rgba(15,31,74,0.05)] sm:shadow-xs">
              <div className="flex sm:block items-center gap-2.5">
                <div className="w-8 h-8 sm:w-12 sm:h-12 shrink-0 rounded-lg sm:rounded-xl bg-blue-50 text-[#1a3068] border border-blue-100 flex items-center justify-center font-bold sm:mb-3">
                  <ShieldCheck className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
                <h3 className="font-bold text-xs sm:text-lg text-slate-900 leading-tight">
                  Official Cutoff Archive
                </h3>
              </div>
              <p className="text-[11px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed mt-1.5 sm:mt-2">
                Opening and closing ranks compiled directly from institutional counseling bodies like JoSAA, CSAB, and State Counseling Cells.
              </p>
            </div>

            <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-[0_2px_8px_rgba(15,31,74,0.05)] sm:shadow-xs">
              <div className="flex sm:block items-center gap-2.5">
                <div className="w-8 h-8 sm:w-12 sm:h-12 shrink-0 rounded-lg sm:rounded-xl bg-emerald-50 text-[#1F8040] border border-emerald-100 flex items-center justify-center font-bold sm:mb-3">
                  <Calculator className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
                <h3 className="font-bold text-xs sm:text-lg text-slate-900 leading-tight">
                  College &amp; Branch Predictor
                </h3>
              </div>
              <p className="text-[11px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed mt-1.5 sm:mt-2">
                Enter your exam score, home state, and category to see which institutes and branches match your admission prospects.
              </p>
            </div>

            <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-[0_2px_8px_rgba(15,31,74,0.05)] sm:shadow-xs">
              <div className="flex sm:block items-center gap-2.5">
                <div className="w-8 h-8 sm:w-12 sm:h-12 shrink-0 rounded-lg sm:rounded-xl bg-red-50 text-[#C41E1E] border border-red-100 flex items-center justify-center font-bold sm:mb-3">
                  <MessageSquare className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
                <h3 className="font-bold text-xs sm:text-lg text-slate-900 leading-tight">
                  Dedicated Admission Guidance
                </h3>
              </div>
              <p className="text-[11px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed mt-1.5 sm:mt-2">
                Connect with verified academic counselors for personalized guidance on course fee structures, hostels, and scholarship options.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
