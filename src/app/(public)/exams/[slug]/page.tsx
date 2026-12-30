import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  ExternalLink,
  FileText,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

interface ExamPageProps {
  params: Promise<{ slug: string }>;
}

function normalizeBlogLink(raw: unknown): { href: string; external: boolean } | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return { href: trimmed, external: false };
  if (/^https?:\/\//i.test(trimmed)) return { href: trimmed, external: true };
  return null;
}

export async function generateMetadata({ params }: ExamPageProps) {
  const { slug } = await params;
  const exam = await db.exam.findUnique({
    where: { slug },
  });

  if (!exam) {
    return constructSeoMetadata({
      title: "Exam Not Found",
      description: "Requested entrance exam details not found.",
    });
  }

  const pattern = (exam.patternJson as Record<string, unknown> | null) || {};
  const shortName =
    typeof pattern.shortName === "string" && pattern.shortName.trim()
      ? pattern.shortName.trim()
      : null;

  return constructSeoMetadata({
    title: `${shortName ? `${shortName} (${exam.name})` : exam.name}: Exam Dates, Syllabus, Pattern & Cutoffs`,
    description: `Complete guide for ${exam.name} conducted by ${exam.conductingBody}. Check application deadlines, syllabus, exam pattern, and participating colleges.`,
    canonicalPath: `/exams/${slug}`,
  });
}

export default async function ExamHubPage({ params }: ExamPageProps) {
  const { slug } = await params;

  const exam = await db.exam.findUnique({
    where: { slug },
    include: {
      cutoffs: {
        where: { collegeCourse: { college: { isPublished: true } } },
        take: 8,
        include: {
          collegeCourse: {
            include: {
              college: true,
              course: true,
            },
          },
        },
      },
    },
  });

  if (!exam) notFound();

  const pattern = (exam.patternJson as Record<string, unknown> | null) || {};
  const shortName =
    typeof pattern.shortName === "string" && pattern.shortName.trim()
      ? pattern.shortName.trim()
      : null;
  const relatedBlog = normalizeBlogLink(pattern.blogUrl);

  const patternHighlights = Object.entries(pattern).filter(
    ([key, value]) =>
      !["counselingSchedule", "shortName", "blogUrl"].includes(key) &&
      value !== null &&
      value !== undefined &&
      String(value).trim() !== "",
  );

  const formatDate = (d: Date | null) => {
    if (!d) return null;
    const dt = new Date(d);
    if (dt.getFullYear() < 2027) return "2027 dates not officially announced yet";
    return dt.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const appStart = formatDate(exam.applicationStart);
  const appEnd = formatDate(exam.applicationEnd);
  const examDateLabel = formatDate(exam.examDate);
  const resultDateLabel = formatDate(exam.resultDate);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Entrance Exams", href: `/exams/${exam.slug}` },
          { label: shortName || exam.name },
        ]}
      />

      {/* Unified Editorial Exam Header (directly on page — no clunky outer boxes) */}
      <header className="mt-4 pb-6 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {shortName && (
            <span className="text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#1a3068] text-white uppercase tracking-wide">
              {shortName}
            </span>
          )}
          <span className="text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {exam.stream}
          </span>
          <span className="text-[10px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {exam.examLevel} Level
          </span>
        </div>

        <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-snug">
          {exam.name}
        </h1>

        <p className="text-xs sm:text-sm text-muted-foreground">
          Conducted by <strong className="text-foreground">{exam.conductingBody}</strong>
        </p>

        {/* Action Links: Related Blog (if set by Admin) + Rank Predictor */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {relatedBlog &&
            (relatedBlog.external ? (
              <a
                href={relatedBlog.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a3068] text-white hover:bg-[#152754] text-xs font-bold transition-colors shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Related Blog Guide</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <Link
                href={relatedBlog.href}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a3068] text-white hover:bg-[#152754] text-xs font-bold transition-colors shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Related Blog Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ))}

          <Link
            href={`/college-predictor/${exam.slug}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors"
          >
            <Calculator className="w-3.5 h-3.5 text-amber-600" />
            <span>Open {shortName || exam.slug.toUpperCase()} Predictor</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Key Dates & Pattern Strip — clean inline grid with subtle dividers */}
      {(appStart || appEnd || examDateLabel || resultDateLabel || patternHighlights.length > 0) && (
        <section className="py-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
          {(appStart || appEnd || examDateLabel || resultDateLabel) && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              {(appStart || appEnd) && (
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mb-0.5">
                    <Calendar className="w-3 h-3 text-[#1a3068]" /> Application Window
                  </span>
                  <p className="font-bold text-foreground">
                    {appStart || "TBA"} – {appEnd || "TBA"}
                  </p>
                </div>
              )}

              {examDateLabel && (
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mb-0.5">
                    <FileText className="w-3 h-3 text-emerald-600" /> Exam Date
                  </span>
                  <p className="font-bold text-[#1a3068]">{examDateLabel}</p>
                </div>
              )}

              {resultDateLabel && (
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mb-0.5">
                    <Calendar className="w-3 h-3 text-amber-600" /> Result Date
                  </span>
                  <p className="font-bold text-emerald-700">{resultDateLabel}</p>
                </div>
              )}
            </div>
          )}

          {patternHighlights.length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              {patternHighlights.map(([k, v]) => (
                <div key={k} className="flex items-center gap-1.5">
                  <span className="text-muted-foreground capitalize">
                    {k.replace(/([A-Z])/g, " $1")}:
                  </span>
                  <strong className="text-foreground">{String(v)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Unified Reading Flow */}
      <article className="divide-y divide-slate-200 dark:divide-slate-800">
        {/* About the Examination */}
        <section className="py-6 sm:py-8 space-y-3">
          <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
            About {shortName || exam.name}
          </h2>
          <div
            className="blog-prose text-xs sm:text-sm leading-relaxed text-foreground/90"
            dangerouslySetInnerHTML={{ __html: exam.overviewHtml }}
          />
        </section>

        {/* Counseling Schedule */}
        {typeof pattern.counselingSchedule === "string" &&
          pattern.counselingSchedule.trim() && (
            <section className="py-6 sm:py-8 space-y-3">
              <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
                Counseling Schedule &amp; Process
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                {pattern.counselingSchedule}
              </p>
            </section>
          )}

        {/* Syllabus */}
        {exam.syllabusHtml && (
          <section className="py-6 sm:py-8 space-y-3">
            <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
              Syllabus Breakdown
            </h2>
            <div
              className="blog-prose text-xs sm:text-sm leading-relaxed text-foreground/90"
              dangerouslySetInnerHTML={{ __html: exam.syllabusHtml }}
            />
          </section>
        )}

        {/* Participating Colleges & Cutoffs */}
        {exam.cutoffs.length > 0 && (
          <section className="py-6 sm:py-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
                Participating Colleges &amp; Cutoffs
              </h2>
              <Link
                href={`/college-predictor/${exam.slug}`}
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Check Your Rank</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800">
              {exam.cutoffs.map((cut) => (
                <Link
                  key={cut.id}
                  href={`/college/${cut.collegeCourse.college.slug}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-[#1a3068] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-xs sm:text-sm text-foreground truncate">
                        {cut.collegeCourse.college.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {cut.collegeCourse.course.degree} · {cut.collegeCourse.specialization} ({cut.category}, {cut.quota})
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    {cut.closingRank != null ? (
                      <span className="font-bold text-[#1a3068]">
                        Rank {cut.closingRank.toLocaleString("en-IN")}
                      </span>
                    ) : cut.cutoffPercentile != null ? (
                      <span className="font-bold text-[#1a3068]">
                        {cut.cutoffPercentile}%ile
                      </span>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
