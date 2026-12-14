import { z } from "zod";

export const KEYWORD_CATEGORIES = [
  { key: "PRIMARY", label: "Primary Keywords", targetCount: 20 },
  { key: "SECONDARY", label: "Secondary Keywords", targetCount: 30 },
  { key: "LONG_TAIL", label: "Long-Tail Keywords", targetCount: 60 },
  { key: "SHORT_TAIL", label: "Short-Tail Keywords", targetCount: 20 },
  { key: "SEMANTIC", label: "Semantic Keywords", targetCount: 35 },
  { key: "TRENDING", label: "Trending Keyword Ideas", targetCount: 30 },
  { key: "STUDENT_SEARCH", label: "Student Search Keywords", targetCount: 30 },
  { key: "QUESTION_BASED", label: "Question-Based Keywords", targetCount: 40 },
  { key: "LOCATION_BASED", label: "Location-Based Keywords", targetCount: 30 },
  { key: "ADMISSION_RELATED", label: "Admission-Related Keywords", targetCount: 25 },
  { key: "AI_TECHNOLOGY", label: "AI and Technology Keywords", targetCount: 20 },
  { key: "HIGH_INTENT", label: "High-Intent Keywords", targetCount: 25 },
] as const;

export type KeywordCategoryKey = (typeof KEYWORD_CATEGORIES)[number]["key"];
export type KeywordPriority = "P1_PRIMARY" | "P2_SUPPORTING" | "P3_FUTURE";

export const SEARCH_INTENT_OPTIONS = [
  "Informational",
  "Navigational",
  "Commercial Investigation",
  "Transactional",
  "College Comparison",
  "Local Search",
  "Educational Research",
] as const;

export const TARGET_AUDIENCE_OPTIONS = [
  "Class 10 Students",
  "Class 12 Students",
  "Undergraduate Students",
  "Postgraduate Students",
  "Engineering Aspirants",
  "Medical Aspirants",
  "Management Aspirants",
  "Parents",
  "Entrance Examination Candidates",
  "Scholarship Applicants",
  "Career-Oriented Students",
] as const;

export const TARGET_LOCATION_OPTIONS = [
  "Odisha",
  "Bhubaneswar",
  "Cuttack",
  "Rourkela",
  "Sambalpur",
  "Berhampur",
  "Other Odisha Locations",
  "India",
  "Other Indian States",
  "International Locations",
] as const;

export const ARTICLE_TYPE_OPTIONS = [
  "College Admission Guides",
  "College Comparison Articles",
  "College Ranking Articles",
  "Entrance Examination Guides",
  "Cutoff Analysis",
  "Counselling Guides",
  "Course Information",
  "Scholarship Guides",
  "Career Guidance",
  "Education News",
  "Examination Updates",
  "Admission Deadline Updates",
  "Government Education Schemes",
  "AI and Technology Education",
  "Study Abroad Guides",
  "Placement and Career Analysis",
  "Educational How-To Articles",
  "Evergreen Educational Resources",
] as const;

export const EDITORIAL_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "RESEARCH_IN_PROGRESS", label: "Research in Progress" },
  { value: "CONTENT_GENERATED", label: "Content Generated" },
  { value: "PENDING_FACT_CHECK", label: "Pending Fact-Check" },
  { value: "PENDING_EDITORIAL_REVIEW", label: "Pending Editorial Review" },
  { value: "CHANGES_REQUESTED", label: "Changes Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export const REVIEW_FREQUENCY_OPTIONS = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "ANNUALLY", label: "Annually" },
  { value: "CUSTOM", label: "Custom Date" },
  { value: "NONE", label: "No Scheduled Review" },
] as const;

export interface KeywordItem {
  id: string;
  keyword: string;
  category: KeywordCategoryKey;
  intent: string;
  priority: KeywordPriority;
  volumeLabel: string;
  difficultyLabel: string;
  competitionLabel: string;
  trendLabel: string;
  geography: string;
  source: string;
  lastResearchedAt: string;
  selected: boolean;
}

export interface KeywordResearchLibrary {
  mainTopic: string;
  primaryFocusKeyword: string;
  secondaryFocusKeywords: string[];
  notes: string;
  lastResearchedAt: string | null;
  items: KeywordItem[];
}

export interface ContentStrategyData {
  mainTopic: string;
  primaryFocusKeyword: string;
  secondaryFocusKeywords: string[];
  supportingKeywordsText: string;
  searchIntents: string[];
  primaryIntent: string;
  targetAudiences: string[];
  customAudience: string;
  targetLocations: string[];
  customLocation: string;
  academicYear: string;
  isEvergreen: boolean;
  articleType: string;
  writingTone: string;
  contentDepth: string;
  preferredLength: string;
  contentLanguage: string;
  customCategory?: string;
}

export function blogCategoryLabel(post: {
  category: string;
  contentStrategyJson?: unknown;
}): string {
  const strategy = post.contentStrategyJson as { customCategory?: string } | null | undefined;
  const custom = typeof strategy?.customCategory === "string" ? strategy.customCategory.trim() : "";
  return custom || post.category.replace(/_/g, " ");
}

export interface FeaturedImageMeta {
  fileName: string;
  altText: string;
  title: string;
  caption: string;
  description: string;
  credit: string;
  sourceUrl: string;
  license: string;
  socialImageUrl: string;
  focalPoint: string;
  cropPreset: string;
  width?: number | null;
  height?: number | null;
  optimized?: boolean;
  isDecorative?: boolean;
}

export interface SocialMeta {
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
}

export type SourceVerificationStatus =
  | "PENDING_REVIEW"
  | "VERIFIED"
  | "UNVERIFIED"
  | "OUTDATED";

export interface OfficialSourceItem {
  id: string;
  name: string;
  organization: string;
  url: string;
  sourceType: string;
  referencedClaim: string;
  publishedDate: string;
  lastVerifiedDate: string;
  status: SourceVerificationStatus;
  verifiedBy: string;
  notes: string;
  httpStatus?: number | null;
  lastCheckedAt?: string | null;
}

export interface InternalLinkSuggestion {
  id: string;
  anchorText: string;
  targetTitle: string;
  targetType: "College" | "Course" | "Exam" | "BlogArticle";
  targetUrl: string;
  relevanceExplanation: string;
  status: "SUGGESTED" | "APPROVED" | "REJECTED" | "INSERTED";
}

export interface RelatedNewsLinkItem {
  id: string;
  url: string;
  title?: string;
  imageUrl?: string;
  authorName?: string;
  publishedDate?: string;
}

export interface InternalLinksData {
  relatedCourseSlugs: string[];
  relatedExamSlugs: string[];
  relatedBlogIds: string[];
  relatedNewsLinks?: RelatedNewsLinkItem[];
  suggestions: InternalLinkSuggestion[];
}

export interface CompetitorEntry {
  title: string;
  url: string;
  researchedAt: string;
  mainTopics: string[];
  commonQuestions: string[];
  contentFormats: string[];
  missingTopics: string[];
  unansweredQuestions: string[];
  opportunities: string[];
}

export interface CompetitorGapData {
  dataStatus: "AVAILABLE" | "UNAVAILABLE";
  statusMessage: string;
  researchedAt: string | null;
  competitors: CompetitorEntry[];
  missingTopics: string[];
  unansweredQuestions: string[];
  contentImprovements: string[];
  uniqueOpportunities: string[];
  keywordOpportunities: string[];
  notes: string;
}

export type SeoCheckStatus =
  | "PASSED"
  | "NEEDS_IMPROVEMENT"
  | "FAILED"
  | "NOT_APPLICABLE"
  | "NOT_YET_VERIFIED";

export interface SeoCheckResult {
  id: string;
  category: string;
  label: string;
  status: SeoCheckStatus;
  explanation: string;
  problem: string;
  recommendation: string;
  fieldTarget: string;
  requiresPublishedPage?: boolean;
  quickFixId?: string;
}

export interface SeoCategoryScore {
  category: string;
  score: number;
  maxScore: number;
}

export interface SeoAuditReport {
  totalScore: number;
  categoryScores: SeoCategoryScore[];
  checks: SeoCheckResult[];
  disclaimer: string;
}

export const KeywordItemSchema = z.object({
  id: z.string().min(1),
  keyword: z.string().trim().min(1).max(160),
  category: z.enum([
    "PRIMARY",
    "SECONDARY",
    "LONG_TAIL",
    "SHORT_TAIL",
    "SEMANTIC",
    "TRENDING",
    "STUDENT_SEARCH",
    "QUESTION_BASED",
    "LOCATION_BASED",
    "ADMISSION_RELATED",
    "AI_TECHNOLOGY",
    "HIGH_INTENT",
  ]),
  intent: z.string().max(80).default("Informational"),
  priority: z.enum(["P1_PRIMARY", "P2_SUPPORTING", "P3_FUTURE"]).default("P2_SUPPORTING"),
  volumeLabel: z.string().max(60).default("Data unavailable"),
  difficultyLabel: z.string().max(60).default("Data unavailable"),
  competitionLabel: z.string().max(60).default("Data unavailable"),
  trendLabel: z.string().max(60).default("Data unavailable"),
  geography: z.string().max(80).default("India"),
  source: z.string().max(80).default("AI-suggested keyword"),
  lastResearchedAt: z.string().max(60),
  selected: z.boolean().default(true),
});

export const EMPTY_CONTENT_STRATEGY: ContentStrategyData = {
  mainTopic: "",
  primaryFocusKeyword: "",
  secondaryFocusKeywords: [],
  supportingKeywordsText: "",
  searchIntents: ["Informational"],
  primaryIntent: "Informational",
  targetAudiences: ["Undergraduate Students"],
  customAudience: "",
  targetLocations: ["India"],
  customLocation: "",
  academicYear: "2027",
  isEvergreen: false,
  articleType: "College Admission Guides",
  writingTone: "Clear, authoritative & student-friendly",
  contentDepth: "Comprehensive Guide",
  preferredLength: "1200-1800 words",
  contentLanguage: "English",
  customCategory: "",
};

export const EMPTY_KEYWORD_LIBRARY: KeywordResearchLibrary = {
  mainTopic: "",
  primaryFocusKeyword: "",
  secondaryFocusKeywords: [],
  notes: "",
  lastResearchedAt: null,
  items: [],
};

export const EMPTY_IMAGE_META: FeaturedImageMeta = {
  fileName: "",
  altText: "",
  title: "",
  caption: "",
  description: "",
  credit: "",
  sourceUrl: "",
  license: "",
  socialImageUrl: "",
  focalPoint: "center",
  cropPreset: "16:9",
  width: null,
  height: null,
  optimized: false,
  isDecorative: false,
};

export const EMPTY_SOCIAL_META: SocialMeta = {
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
};

export const EMPTY_INTERNAL_LINKS: InternalLinksData = {
  relatedCourseSlugs: [],
  relatedExamSlugs: [],
  relatedBlogIds: [],
  relatedNewsLinks: [],
  suggestions: [],
};

export const EMPTY_COMPETITOR_GAP: CompetitorGapData = {
  dataStatus: "UNAVAILABLE",
  statusMessage:
    "External search analytics/competitor API is not configured. Supply competing educational URLs manually to inspect headings and topic gaps without fabricating rankings or traffic metrics.",
  researchedAt: null,
  competitors: [],
  missingTopics: [],
  unansweredQuestions: [],
  contentImprovements: [],
  uniqueOpportunities: [],
  keywordOpportunities: [],
  notes: "",
};
