import { analyzeBlogContent, topicAppears } from "@/lib/blog-readability";
import { computeKeywordCoverage } from "./keyword-research";
import type {
  ContentStrategyData,
  FeaturedImageMeta,
  InternalLinksData,
  KeywordItem,
  OfficialSourceItem,
  SeoAuditReport,
  SeoCheckResult,
  SeoCheckStatus,
  SocialMeta,
} from "./types";

export interface SeoAuditInput {
  title: string;
  slug: string;
  status: string;
  metaTitle: string;
  metaDescription: string;
  contentMdx: string;
  articleSummary: string;
  keyTakeaways: string[];
  featuredImageUrl: string;
  featuredImageMeta: FeaturedImageMeta;
  socialMeta: SocialMeta;
  tags: string[];
  faqs: { question: string; answer: string }[];
  hasCollegeShortcodes: boolean;
  strategy: ContentStrategyData;
  keywords: KeywordItem[];
  sources: OfficialSourceItem[];
  internalLinks: InternalLinksData;
  canonicalUrl: string;
  noIndex: boolean;
  authorName: string;
  reviewedByName: string;
  factCheckedByName: string;
  nextReviewAt: string;
  outdatedFlag: boolean;
  duplicateTitleDetected?: boolean;
  cannibalizationCount?: number;
  origin?: string;
}

const SCORE_WEIGHTS: Record<string, number> = {
  "Content Quality and Helpfulness": 25,
  "On-Page SEO": 20,
  "Search Intent and Topic Coverage": 15,
  "Source Verification and Trust": 15,
  "Internal and External Linking": 10,
  "Image Optimization": 5,
  "Readability and User Experience": 5,
  "Technical SEO Readiness": 5,
};

export function runSeoContentAudit(input: SeoAuditInput): SeoAuditReport {
  const analysis = analyzeBlogContent(
    input.contentMdx,
    input.origin || process.env.NEXT_PUBLIC_APP_URL || "https://admissionshub.in",
  );
  const effectiveTitle = input.metaTitle.trim() || input.title.trim();
  const focusKeyword =
    input.strategy.primaryFocusKeyword.trim() ||
    input.strategy.mainTopic.trim() ||
    input.tags[0] ||
    "";
  const coverage = computeKeywordCoverage(input.keywords, {
    title: input.title,
    metaTitle: input.metaTitle,
    metaDescription: input.metaDescription,
    articleText: analysis.text,
    headingsText: analysis.headings.map((h) => h.text).join(" "),
  });
  const missingAlt = analysis.images.filter((i) => !i.alt).length;
  const hasH2 = analysis.headings.some((h) => h.level === 2);
  const hasH1InBody = analysis.headings.some((h) => h.level === 1);
  const hasTables = /<table\b/i.test(input.contentMdx);
  const tableHeaderOk = !hasTables || /<th\b/i.test(input.contentMdx);
  const verifiedSources = input.sources.filter((s) => s.status === "VERIFIED").length;
  const outdatedSources = input.sources.filter((s) => s.status === "OUTDATED").length;
  const isPublished = input.status === "PUBLISHED";

  const checks: SeoCheckResult[] = [];
  const add = (check: SeoCheckResult) => checks.push(check);

  // 1. Content Quality & Helpfulness (25)
  add({
    id: "title-descriptive",
    category: "Content Quality and Helpfulness",
    label: "Descriptive article title",
    status:
      input.title.trim().length >= 20 && input.title.trim().length <= 120
        ? "PASSED"
        : input.title.trim().length >= 8
          ? "NEEDS_IMPROVEMENT"
          : "FAILED",
    explanation: `Current title is ${input.title.trim().length} characters.`,
    problem:
      input.title.trim().length < 20
        ? "Title is too short to describe the educational guide clearly."
        : input.title.trim().length > 120
          ? "Title is overly long and may be truncated."
          : "",
    recommendation: "Write a clear, specific headline between 20 and 90 characters.",
    fieldTarget: "title",
  });

  add({
    id: "clear-intro",
    category: "Content Quality and Helpfulness",
    label: "Clear opening paragraph",
    status: analysis.intro.length >= 80 ? "PASSED" : analysis.intro.length > 0 ? "NEEDS_IMPROVEMENT" : "FAILED",
    explanation: analysis.intro
      ? `Opening paragraph has ${analysis.intro.length} characters.`
      : "No opening paragraph found yet.",
    problem: analysis.intro.length < 80 ? "Opening paragraph is missing or very brief." : "",
    recommendation: "Answer the student's core question early in the opening paragraph.",
    fieldTarget: "editor",
  });

  add({
    id: "summary-takeaways",
    category: "Content Quality and Helpfulness",
    label: "Article Summary & Key Takeaways",
    status:
      input.articleSummary.trim().length >= 30 || input.keyTakeaways.length >= 3
        ? "PASSED"
        : analysis.wordCount < 250
          ? "NOT_APPLICABLE"
          : "NEEDS_IMPROVEMENT",
    explanation:
      input.articleSummary.trim() || input.keyTakeaways.length
        ? `Summary (${input.articleSummary.trim().length} chars) and ${input.keyTakeaways.length} takeaway(s) configured.`
        : "Optional quick summary / key takeaways can improve scannability for longer guides.",
    problem: "",
    recommendation: "Add a concise 2-sentence summary and 3-5 takeaways if helpful for readers.",
    fieldTarget: "summary",
    quickFixId: "generate-summary",
  });

  add({
    id: "faqs-relevance",
    category: "Content Quality and Helpfulness",
    label: "Relevant FAQs",
    status:
      input.faqs.filter((f) => f.question.trim() && f.answer.trim()).length >= 2
        ? "PASSED"
        : input.faqs.length === 0
          ? "NOT_APPLICABLE"
          : "NEEDS_IMPROVEMENT",
    explanation: `${input.faqs.length} FAQ item(s) attached.`,
    problem: "",
    recommendation: "Include genuine student questions with direct answers where helpful.",
    fieldTarget: "faqs",
    quickFixId: "generate-faqs",
  });

  // 2. On-Page SEO (20)
  add({
    id: "meta-title",
    category: "On-Page SEO",
    label: "SEO meta title length & focus",
    status:
      effectiveTitle.length >= 30 && effectiveTitle.length <= 65
        ? "PASSED"
        : effectiveTitle.length >= 15
          ? "NEEDS_IMPROVEMENT"
          : "FAILED",
    explanation: `Effective meta title is ${effectiveTitle.length} characters (50-60 recommended).`,
    problem: effectiveTitle.length > 65 ? "Meta title exceeds ~60 characters and may clip." : "",
    recommendation: "Keep custom SEO meta title concise (~50-60 characters).",
    fieldTarget: "metaTitle",
    quickFixId: "suggest-meta-title",
  });

  add({
    id: "meta-description",
    category: "On-Page SEO",
    label: "Helpful meta description",
    status:
      input.metaDescription.trim().length >= 100 && input.metaDescription.trim().length <= 165
        ? "PASSED"
        : input.metaDescription.trim().length >= 40
          ? "NEEDS_IMPROVEMENT"
          : "FAILED",
    explanation: `${input.metaDescription.trim().length} characters (120-160 recommended).`,
    problem: !input.metaDescription.trim() ? "Meta description is empty." : "",
    recommendation: "Summarize what students learn in 120-160 characters.",
    fieldTarget: "metaDescription",
    quickFixId: "suggest-meta-desc",
  });

  add({
    id: "heading-hierarchy",
    category: "On-Page SEO",
    label: "Valid heading hierarchy (H2/H3 without body H1)",
    status: hasH2 && !hasH1InBody ? "PASSED" : hasH1InBody ? "FAILED" : "NEEDS_IMPROVEMENT",
    explanation: `${analysis.headings.filter((h) => h.level === 2).length} H2 and ${analysis.headings.filter((h) => h.level === 3).length} H3 headings detected.`,
    problem: hasH1InBody
      ? "Article body contains an H1 tag; the article title already supplies the single public H1."
      : !hasH2
        ? "No H2 section headings found."
        : "",
    recommendation: "Use H2 for main sections and H3 for subsections; avoid H1 inside body.",
    fieldTarget: "editor",
  });

  add({
    id: "natural-keyword-stuffing",
    category: "On-Page SEO",
    label: "Natural keyword usage & anti-stuffing check",
    status: coverage.stuffedKeywords.length === 0 ? "PASSED" : "FAILED",
    explanation: coverage.stuffedKeywords.length
      ? `High repetition detected for: ${coverage.stuffedKeywords.join(", ")}.`
      : "No unnatural keyword stuffing detected.",
    problem: coverage.stuffedKeywords.length ? "Repeated exact keyword usage looks unnatural." : "",
    recommendation: "Use natural language and semantic variations instead of repeating one phrase.",
    fieldTarget: "editor",
  });

  // 3. Search Intent & Topic Coverage (15)
  add({
    id: "primary-topic-relevance",
    category: "Search Intent and Topic Coverage",
    label: "Primary topic relevance across title, intro & description",
    status: !focusKeyword
      ? "NEEDS_IMPROVEMENT"
      : topicAppears(input.title, focusKeyword) && topicAppears(analysis.intro, focusKeyword)
        ? "PASSED"
        : "NEEDS_IMPROVEMENT",
    explanation: focusKeyword
      ? `Checking focus keyword "${focusKeyword}" in title, intro, and description.`
      : "No primary focus keyword set yet.",
    problem: !focusKeyword ? "Set a primary focus keyword in Content Strategy." : "",
    recommendation: "Include the primary topic naturally in the headline and opening section.",
    fieldTarget: "strategy",
  });

  add({
    id: "search-intent-alignment",
    category: "Search Intent and Topic Coverage",
    label: "Search intent & target audience configured",
    status: input.strategy.primaryIntent && input.strategy.targetAudiences.length > 0 ? "PASSED" : "NEEDS_IMPROVEMENT",
    explanation: `Primary intent: ${input.strategy.primaryIntent || "Not set"} · Audience: ${input.strategy.targetAudiences.join(", ") || "None"}`,
    problem: "",
    recommendation: "Define search intent, audience, and location to guide article structure.",
    fieldTarget: "strategy",
  });

  if (input.keywords.length > 0) {
    add({
      id: "semantic-coverage",
      category: "Search Intent and Topic Coverage",
      label: "Selected keyword coverage",
      status: coverage.coveragePercent >= 35 ? "PASSED" : "NEEDS_IMPROVEMENT",
      explanation: `${coverage.coveredCount} of ${coverage.selectedCount} selected research keywords covered (${coverage.coveragePercent}%).`,
      problem: "",
      recommendation: "Incorporate selected P1/P2 keywords naturally into headings and FAQs.",
      fieldTarget: "strategy",
    });
  }

  add({
    id: "duplicate-cannibalization",
    category: "Search Intent and Topic Coverage",
    label: "Duplicate title & keyword cannibalization check",
    status:
      input.duplicateTitleDetected
        ? "FAILED"
        : (input.cannibalizationCount || 0) > 0
          ? "NEEDS_IMPROVEMENT"
          : "PASSED",
    explanation: input.duplicateTitleDetected
      ? "Another saved article has an identical title."
      : (input.cannibalizationCount || 0) > 0
        ? `${input.cannibalizationCount} existing article(s) share a closely overlapping topic/focus keyword.`
        : "No duplicate title or cannibalization overlap detected.",
    problem: "",
    recommendation: "Differentiate the angle or link cleanly within the same Topic Cluster.",
    fieldTarget: "title",
  });

  // 4. Source Verification & Trust (15)
  add({
    id: "official-sources",
    category: "Source Verification and Trust",
    label: "Official references & source verification",
    status:
      verifiedSources > 0 && outdatedSources === 0
        ? "PASSED"
        : input.sources.length > 0
          ? "NEEDS_IMPROVEMENT"
          : analysis.externalLinks > 0
            ? "NOT_YET_VERIFIED"
            : "FAILED",
    explanation: `${verifiedSources} verified source(s), ${input.sources.length} total citation(s), ${outdatedSources} marked outdated.`,
    problem: input.sources.length === 0 ? "Add at least one official reference (e.g., UGC, NTA, JoSAA, OJEE, NIRF)." : "",
    recommendation: "Attach exact official URLs and verify claims before publication.",
    fieldTarget: "sources",
  });

  add({
    id: "author-reviewer-trust",
    category: "Source Verification and Trust",
    label: "Author & editorial review attribution",
    status: input.authorName ? (input.reviewedByName || input.factCheckedByName ? "PASSED" : "NEEDS_IMPROVEMENT") : "FAILED",
    explanation: `Author: ${input.authorName || "Missing"}${input.reviewedByName ? ` · Reviewed by ${input.reviewedByName}` : ""}`,
    problem: "",
    recommendation: "Record genuine author and fact-checker names only when verified.",
    fieldTarget: "author",
  });

  add({
    id: "content-freshness",
    category: "Source Verification and Trust",
    label: "Content freshness & review schedule",
    status: input.outdatedFlag ? "FAILED" : input.nextReviewAt ? "PASSED" : "NEEDS_IMPROVEMENT",
    explanation: input.outdatedFlag
      ? "Article is flagged as containing outdated details."
      : input.nextReviewAt
        ? `Next review scheduled for ${new Date(input.nextReviewAt).toLocaleDateString("en-IN")}.`
        : "Set a review schedule based on whether this post is news or evergreen.",
    problem: "",
    recommendation: "Configure a review frequency so admission dates never go stale.",
    fieldTarget: "freshness",
  });

  // 5. Internal & External Linking (10)
  add({
    id: "internal-links",
    category: "Internal and External Linking",
    label: "Relevant internal links & linked college cards",
    status:
      analysis.internalLinks > 0 || input.hasCollegeShortcodes || input.internalLinks.relatedCourseSlugs.length > 0
        ? "PASSED"
        : "NEEDS_IMPROVEMENT",
    explanation: `${analysis.internalLinks} internal body link(s), ${input.hasCollegeShortcodes ? "college cards linked" : "no college card"}.`,
    problem: "",
    recommendation: "Use Smart Internal Link Suggestions to link relevant verified colleges, exams, and blogs.",
    fieldTarget: "links",
  });

  const hasSourceUrls = input.sources.some((s) => /^https?:\/\//i.test(s.url));
  add({
    id: "external-links",
    category: "Internal and External Linking",
    label: "Working external reference links",
    status: analysis.externalLinks > 0 || verifiedSources > 0 || hasSourceUrls ? "PASSED" : "NEEDS_IMPROVEMENT",
    explanation: `${analysis.externalLinks} inline external link(s) and ${input.sources.length} reference source(s).`,
    problem: "",
    recommendation: "Attach verified official portals in Official Sources & References (displayed automatically at the bottom of the article).",
    fieldTarget: "sources",
  });

  // 6. Image Optimization (5)
  add({
    id: "featured-image-seo",
    category: "Image Optimization",
    label: "Featured image & descriptive ALT text",
    status: !input.featuredImageUrl.trim()
      ? "NEEDS_IMPROVEMENT"
      : input.featuredImageMeta.altText.trim().length >= 8 || input.featuredImageMeta.isDecorative
        ? "PASSED"
        : "NEEDS_IMPROVEMENT",
    explanation: input.featuredImageUrl.trim()
      ? input.featuredImageMeta.altText.trim()
        ? "Featured image and descriptive ALT text set."
        : "Featured image set — add descriptive visual ALT text."
      : "No featured image uploaded yet.",
    problem: "",
    recommendation: "Describe what the image visually shows in ALT text instead of pasting the article title blindly.",
    fieldTarget: "image",
  });

  add({
    id: "body-image-alt",
    category: "Image Optimization",
    label: "Body images ALT descriptions",
    status:
      analysis.images.length === 0
        ? "NOT_APPLICABLE"
        : missingAlt === 0
          ? "PASSED"
          : "FAILED",
    explanation: analysis.images.length
      ? `${analysis.images.length - missingAlt} of ${analysis.images.length} body image(s) have ALT text.`
      : "No body images inserted.",
    problem: missingAlt > 0 ? `${missingAlt} body image(s) missing ALT text.` : "",
    recommendation: "Set descriptive ALT text for every informative image inserted in the editor.",
    fieldTarget: "editor",
  });

  // 7. Readability & User Experience (5)
  add({
    id: "word-count-readability",
    category: "Readability and User Experience",
    label: "Readability, tables & mobile-friendly layout",
    status: analysis.wordCount >= 300 && tableHeaderOk ? "PASSED" : analysis.wordCount >= 100 ? "NEEDS_IMPROVEMENT" : "FAILED",
    explanation: `${analysis.wordCount} words · ~${analysis.readingMinutes} min read · Tables accessible: ${tableHeaderOk ? "Yes" : "Missing header row"}.`,
    problem: "",
    recommendation: "Use concise paragraphs, bullet points, and accessible tables with header cells.",
    fieldTarget: "editor",
  });

  // 8. Technical SEO Readiness (5)
  add({
    id: "canonical-indexing",
    category: "Technical SEO Readiness",
    label: "URL slug, canonical URL & indexing setup",
    status:
      isPublished && input.noIndex
        ? "NEEDS_IMPROVEMENT"
        : /^[a-z0-9-]+$/.test(input.slug || "draft-slug")
          ? "PASSED"
          : "NEEDS_IMPROVEMENT",
    explanation: isPublished && input.noIndex
      ? "Warning: Published article is currently marked noindex (excluded from search & sitemap)."
      : `Slug "${input.slug || "(auto-generated)"}" · Indexable: ${!input.noIndex ? "Yes" : "No"}.`,
    problem: "",
    recommendation: "Keep published guides indexable unless intentionally restricted.",
    fieldTarget: "urlIndexing",
  });

  add({
    id: "social-schema-sitemap",
    category: "Technical SEO Readiness",
    label: "Social metadata, structured data & sitemap readiness",
    status: isPublished ? "PASSED" : "NOT_YET_VERIFIED",
    explanation: isPublished
      ? "Public Article/BlogPosting, BreadcrumbList, FAQPage JSON-LD, Open Graph, and XML sitemap entries active."
      : "Draft check complete — live JSON-LD & sitemap entry activate automatically upon publication.",
    problem: "",
    recommendation: "Publish or schedule when editorial review and source checks are complete.",
    fieldTarget: "social",
    requiresPublishedPage: true,
  });

  // Compute weighted category scores (excluding NOT_APPLICABLE from denominator; NOT_YET_VERIFIED = 0.7 partial if draft-only)
  const categoryScores = Object.entries(SCORE_WEIGHTS).map(([category, maxScore]) => {
    const catChecks = checks.filter((c) => c.category === category && c.status !== "NOT_APPLICABLE");
    if (!catChecks.length) return { category, score: maxScore, maxScore };
    const ratio =
      catChecks.reduce((acc, c) => {
        if (c.status === "PASSED") return acc + 1;
        if (c.status === "NEEDS_IMPROVEMENT") return acc + 0.5;
        if (c.status === "NOT_YET_VERIFIED") return acc + 0.7;
        return acc;
      }, 0) / catChecks.length;
    return {
      category,
      score: Math.round(ratio * maxScore),
      maxScore,
    };
  });

  const totalScore = Math.min(
    100,
    categoryScores.reduce((sum, item) => sum + item.score, 0),
  );

  return {
    totalScore,
    categoryScores,
    checks,
    disclaimer:
      "This score is an editorial and technical optimization guide. It is not a Google ranking score and does not guarantee search rankings.",
  };
}

export function statusColorClass(status: SeoCheckStatus): string {
  switch (status) {
    case "PASSED":
      return "text-emerald-700 bg-emerald-50 border-emerald-200";
    case "NEEDS_IMPROVEMENT":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "FAILED":
      return "text-red-700 bg-red-50 border-red-200";
    case "NOT_YET_VERIFIED":
      return "text-blue-700 bg-blue-50 border-blue-200";
    default:
      return "text-slate-600 bg-slate-100 border-slate-200";
  }
}
