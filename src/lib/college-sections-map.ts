import { z } from "zod";
import sanitizeHtml from "sanitize-html";

export const COLLEGE_ITEM_TYPES = [
  "paragraph",
  "list",
  "highlights",
  "keyValue",
  "cards",
  "table",
  "media",
  "documentLinks",
] as const;

export type CollegeItemType = (typeof COLLEGE_ITEM_TYPES)[number];

export interface CollegeItemContent {
  paragraph?: string;
  list?: Array<{ text: string; icon?: string }>;
  highlights?: Array<{ label: string; value: string; icon?: string }>;
  keyValue?: Array<{ label: string; value: string }>;
  cards?: Array<{ title: string; description?: string; image?: string; link?: string }>;
  table?: { columns: string[]; rows: string[][] };
  media?: Array<{ url: string; caption?: string; kind?: "image" | "video" }>;
  documentLinks?: Array<{ label: string; url: string }>;
  faqs?: Array<{ question: string; answer: string }>;
  cta?: { label: string; url: string; note?: string };
  source?: string;
  lastVerifiedAt?: string;
}

export interface DefaultSubTopic {
  key: string;
  title: string;
  defaultType: CollegeItemType;
}

export interface DefaultSectionDef {
  key: string;
  title: string;
  icon: string;
  order: number;
  items: DefaultSubTopic[];
}

export const COLLEGE_SECTIONS_MAP: DefaultSectionDef[] = [
  {
    key: "college-introduction-history",
    title: "College Introduction & History",
    icon: "Building2",
    order: 1,
    items: [
      { key: "about-the-college", title: "About the College", defaultType: "paragraph" },
      { key: "establishment-history", title: "Establishment & History", defaultType: "paragraph" },
      { key: "founder-management", title: "Founder & Management", defaultType: "paragraph" },
      { key: "vision-mission", title: "Vision & Mission", defaultType: "paragraph" },
      { key: "campus-location", title: "Campus Location", defaultType: "keyValue" },
      { key: "key-highlights", title: "Key Highlights", defaultType: "highlights" },
    ],
  },
  {
    key: "accreditation-recognition",
    title: "Accreditation & Recognition",
    icon: "ShieldCheck",
    order: 2,
    items: [
      { key: "naac-accreditation", title: "NAAC Accreditation", defaultType: "paragraph" },
      { key: "nba-accreditation", title: "NBA Accreditation", defaultType: "paragraph" },
      { key: "aicte-approval", title: "AICTE Approval", defaultType: "paragraph" },
      { key: "ugc-recognition", title: "UGC Recognition", defaultType: "paragraph" },
      { key: "university-affiliation", title: "University Affiliation", defaultType: "paragraph" },
      { key: "nirf-ranking", title: "NIRF Ranking", defaultType: "highlights" },
      { key: "awards-achievements", title: "Awards & Achievements", defaultType: "cards" },
    ],
  },
  {
    key: "academic-programmes",
    title: "Academic Programmes",
    icon: "GraduationCap",
    order: 3,
    items: [
      { key: "undergraduate-programmes", title: "Undergraduate Programmes", defaultType: "table" },
      { key: "postgraduate-programmes", title: "Postgraduate Programmes", defaultType: "table" },
      { key: "diploma-programmes", title: "Diploma Programmes", defaultType: "table" },
      { key: "doctoral-programmes", title: "Doctoral Programmes", defaultType: "table" },
      { key: "certificate-courses", title: "Certificate Courses", defaultType: "list" },
      { key: "departments-specializations", title: "Departments & Specializations", defaultType: "cards" },
      { key: "teaching-methodology", title: "Teaching Methodology", defaultType: "paragraph" },
    ],
  },
  {
    key: "infrastructure-facilities",
    title: "Infrastructure & Facilities",
    icon: "Landmark",
    order: 4,
    items: [
      { key: "campus-infrastructure", title: "Campus Infrastructure", defaultType: "paragraph" },
      { key: "smart-classrooms", title: "Smart Classrooms", defaultType: "cards" },
      { key: "central-library", title: "Central Library", defaultType: "paragraph" },
      { key: "digital-library", title: "Digital Library", defaultType: "paragraph" },
      { key: "computer-laboratories", title: "Computer Laboratories", defaultType: "cards" },
      { key: "advanced-laboratories", title: "Advanced Laboratories", defaultType: "cards" },
      { key: "boys-hostel", title: "Boys' Hostel", defaultType: "cards" },
      { key: "girls-hostel", title: "Girls' Hostel", defaultType: "cards" },
      { key: "canteen-cafeteria", title: "Canteen & Cafeteria", defaultType: "paragraph" },
      { key: "sports-gymnasium", title: "Sports & Gymnasium", defaultType: "cards" },
      { key: "medical-facilities", title: "Medical Facilities", defaultType: "list" },
      { key: "transportation", title: "Transportation", defaultType: "keyValue" },
      { key: "wifi-campus", title: "Wi-Fi Campus", defaultType: "highlights" },
      { key: "auditorium-seminar-hall", title: "Auditorium & Seminar Hall", defaultType: "cards" },
    ],
  },
  {
    key: "ai-advanced-technology",
    title: "AI & Advanced Technology",
    icon: "Cpu",
    order: 5,
    items: [
      { key: "artificial-intelligence", title: "Artificial Intelligence", defaultType: "cards" },
      { key: "generative-ai", title: "Generative AI", defaultType: "cards" },
      { key: "machine-learning", title: "Machine Learning", defaultType: "cards" },
      { key: "data-science", title: "Data Science", defaultType: "cards" },
      { key: "robotics-automation", title: "Robotics & Automation", defaultType: "cards" },
      { key: "cybersecurity", title: "Cybersecurity", defaultType: "cards" },
      { key: "cloud-computing", title: "Cloud Computing", defaultType: "cards" },
      { key: "drone-technology", title: "Drone Technology", defaultType: "cards" },
      { key: "internet-of-things", title: "Internet of Things", defaultType: "cards" },
      { key: "electric-vehicle-technology", title: "Electric Vehicle Technology", defaultType: "cards" },
      { key: "ar-vr-technology", title: "AR & VR Technology", defaultType: "cards" },
      { key: "vlsi-semiconductor-technology", title: "VLSI & Semiconductor Technology", defaultType: "cards" },
      { key: "3d-printing", title: "3D Printing", defaultType: "cards" },
    ],
  },
  {
    key: "skill-development-training",
    title: "Skill Development & Training",
    icon: "Wrench",
    order: 6,
    items: [
      { key: "technical-training", title: "Technical Training", defaultType: "list" },
      { key: "software-development-training", title: "Software Development Training", defaultType: "list" },
      { key: "communication-skills", title: "Communication Skills", defaultType: "list" },
      { key: "soft-skills-training", title: "Soft Skills Training", defaultType: "list" },
      { key: "aptitude-training", title: "Aptitude Training", defaultType: "list" },
      { key: "personality-development", title: "Personality Development", defaultType: "list" },
      { key: "professional-certification", title: "Professional Certification", defaultType: "cards" },
      { key: "competitive-examination-training", title: "Competitive Examination Training", defaultType: "list" },
      { key: "industry-oriented-training", title: "Industry-Oriented Training", defaultType: "cards" },
    ],
  },
  {
    key: "startup-entrepreneurship",
    title: "Startup & Entrepreneurship",
    icon: "Rocket",
    order: 7,
    items: [
      { key: "startup-incubation-centre", title: "Startup Incubation Centre", defaultType: "paragraph" },
      { key: "atal-incubation-centre", title: "Atal Incubation Centre", defaultType: "paragraph" },
      { key: "institutions-innovation-council", title: "Institution's Innovation Council", defaultType: "paragraph" },
      { key: "entrepreneurship-development-cell", title: "Entrepreneurship Development Cell", defaultType: "paragraph" },
      { key: "startup-funding-support", title: "Startup Funding Support", defaultType: "highlights" },
      { key: "startup-mentorship", title: "Startup Mentorship", defaultType: "list" },
      { key: "product-prototype-development", title: "Product & Prototype Development", defaultType: "cards" },
      { key: "successful-student-startups", title: "Successful Student Startups", defaultType: "cards" },
      { key: "hackathons-innovation", title: "Hackathons & Innovation", defaultType: "cards" },
    ],
  },
  {
    key: "placement-career-opportunities",
    title: "Placement & Career Opportunities",
    icon: "Briefcase",
    order: 8,
    items: [
      { key: "training-placement-cell", title: "Training & Placement Cell", defaultType: "paragraph" },
      { key: "placement-statistics", title: "Placement Statistics", defaultType: "highlights" },
      { key: "highest-salary-package", title: "Highest Salary Package", defaultType: "highlights" },
      { key: "average-median-package", title: "Average & Median Package", defaultType: "highlights" },
      { key: "top-recruiting-companies", title: "Top Recruiting Companies", defaultType: "cards" },
      { key: "internship-opportunities", title: "Internship Opportunities", defaultType: "list" },
      { key: "campus-recruitment", title: "Campus Recruitment", defaultType: "paragraph" },
      { key: "career-counselling", title: "Career Counselling", defaultType: "list" },
      { key: "mock-interviews", title: "Mock Interviews", defaultType: "list" },
      { key: "higher-education-support", title: "Higher Education Support", defaultType: "list" },
    ],
  },
  {
    key: "faculty-research",
    title: "Faculty & Research",
    icon: "Microscope",
    order: 9,
    items: [
      { key: "experienced-faculty", title: "Experienced Faculty", defaultType: "highlights" },
      { key: "phd-qualified-faculty", title: "PhD Qualified Faculty", defaultType: "highlights" },
      { key: "research-development", title: "Research & Development", defaultType: "paragraph" },
      { key: "research-publications", title: "Research Publications", defaultType: "highlights" },
      { key: "patents-innovations", title: "Patents & Innovations", defaultType: "highlights" },
      { key: "research-laboratories", title: "Research Laboratories", defaultType: "cards" },
      { key: "student-research-projects", title: "Student Research Projects", defaultType: "cards" },
    ],
  },
  {
    key: "industry-international-collaborations",
    title: "Industry & International Collaborations",
    icon: "Globe2",
    order: 10,
    items: [
      { key: "corporate-partnerships", title: "Corporate Partnerships", defaultType: "cards" },
      { key: "industry-mous", title: "Industry MoUs", defaultType: "table" },
      { key: "international-university-partnerships", title: "International University Partnerships", defaultType: "cards" },
      { key: "student-exchange-programmes", title: "Student Exchange Programmes", defaultType: "list" },
      { key: "industrial-visits", title: "Industrial Visits", defaultType: "cards" },
      { key: "industry-expert-sessions", title: "Industry Expert Sessions", defaultType: "cards" },
      { key: "centre-of-excellence", title: "Centre of Excellence", defaultType: "cards" },
    ],
  },
  {
    key: "scholarships-financial-assistance",
    title: "Scholarships & Financial Assistance",
    icon: "BadgeIndianRupee",
    order: 11,
    items: [
      { key: "government-scholarships", title: "Government Scholarships", defaultType: "list" },
      { key: "merit-based-scholarships", title: "Merit-Based Scholarships", defaultType: "list" },
      { key: "category-based-scholarships", title: "Category-Based Scholarships", defaultType: "list" },
      { key: "special-fee-waivers", title: "Special Fee Waivers", defaultType: "list" },
      { key: "education-loan-assistance", title: "Education Loan Assistance", defaultType: "paragraph" },
      { key: "financial-support-schemes", title: "Financial Support Schemes", defaultType: "list" },
    ],
  },
  {
    key: "student-life-activities",
    title: "Student Life & Activities",
    icon: "Users",
    order: 12,
    items: [
      { key: "technical-festivals", title: "Technical Festivals", defaultType: "cards" },
      { key: "cultural-festivals", title: "Cultural Festivals", defaultType: "cards" },
      { key: "sports-activities", title: "Sports Activities", defaultType: "cards" },
      { key: "student-clubs", title: "Student Clubs", defaultType: "cards" },
      { key: "nss-ncc", title: "NSS & NCC", defaultType: "paragraph" },
      { key: "educational-tours", title: "Educational Tours", defaultType: "cards" },
      { key: "student-achievements", title: "Student Achievements", defaultType: "cards" },
      { key: "alumni-network", title: "Alumni Network", defaultType: "paragraph" },
    ],
  },
  {
    key: "student-support-safety",
    title: "Student Support & Safety",
    icon: "HeartHandshake",
    order: 13,
    items: [
      { key: "anti-ragging-committee", title: "Anti-Ragging Committee", defaultType: "paragraph" },
      { key: "campus-security", title: "Campus Security", defaultType: "list" },
      { key: "women-safety", title: "Women Safety", defaultType: "list" },
      { key: "student-grievance-cell", title: "Student Grievance Cell", defaultType: "keyValue" },
      { key: "student-counselling", title: "Student Counselling", defaultType: "paragraph" },
      { key: "academic-mentorship", title: "Academic Mentorship", defaultType: "paragraph" },
      { key: "accessibility-facilities", title: "Accessibility Facilities", defaultType: "list" },
    ],
  },
  {
    key: "admission-information",
    title: "Admission Information",
    icon: "ClipboardCheck",
    order: 14,
    items: [
      { key: "admission-process", title: "Admission Process", defaultType: "paragraph" },
      { key: "eligibility-criteria", title: "Eligibility Criteria", defaultType: "list" },
      { key: "entrance-examinations", title: "Entrance Examinations", defaultType: "list" },
      { key: "counselling-process", title: "Counselling Process", defaultType: "paragraph" },
      { key: "required-documents", title: "Required Documents", defaultType: "list" },
      { key: "fee-structure", title: "Fee Structure", defaultType: "table" },
      { key: "admission-deadlines", title: "Admission Deadlines", defaultType: "keyValue" },
    ],
  },
];

export const CollegeItemContentSchema = z.object({
  paragraph: z.string().max(50000).optional(),
  list: z.array(z.object({ text: z.string().trim().min(1), icon: z.string().trim().optional() })).max(100).optional(),
  highlights: z
    .array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1), icon: z.string().trim().optional() }))
    .max(30)
    .optional(),
  keyValue: z.array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) })).max(100).optional(),
  cards: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        description: z.string().trim().optional(),
        image: z.string().trim().optional(),
        link: z.string().trim().optional(),
      })
    )
    .max(50)
    .optional(),
  table: z
    .object({
      columns: z.array(z.string().trim().min(1)).min(1).max(15),
      rows: z.array(z.array(z.string())).max(200),
    })
    .optional(),
  media: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        caption: z.string().trim().optional(),
        kind: z.enum(["image", "video"]).optional(),
      })
    )
    .max(50)
    .optional(),
  documentLinks: z.array(z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1) })).max(30).optional(),
  faqs: z.array(z.object({ question: z.string().trim().min(1), answer: z.string().trim().min(1) })).max(30).optional(),
  cta: z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1), note: z.string().trim().optional() }).optional(),
  source: z.string().trim().max(500).optional(),
  lastVerifiedAt: z.string().trim().max(50).optional(),
});

export function sanitizeCollegeItemContent(raw: unknown): CollegeItemContent {
  const parsed = CollegeItemContentSchema.safeParse(raw ?? {});
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid item content format.");
  }
  const data = parsed.data;
  const cleaned: CollegeItemContent = {};
  if (data.paragraph && data.paragraph.replace(/<[^>]*>/g, " ").trim().length > 0) {
    cleaned.paragraph = sanitizeHtml(data.paragraph, {
      allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h3", "h4", "blockquote", "a"],
      allowedAttributes: { a: ["href", "target", "rel"] },
    });
  }
  if (data.list && data.list.length > 0) cleaned.list = data.list;
  if (data.highlights && data.highlights.length > 0) cleaned.highlights = data.highlights;
  if (data.keyValue && data.keyValue.length > 0) cleaned.keyValue = data.keyValue;
  if (data.cards && data.cards.length > 0) cleaned.cards = data.cards;
  if (data.table && data.table.columns.length > 0 && data.table.rows.length > 0) cleaned.table = data.table;
  if (data.media && data.media.length > 0) cleaned.media = data.media;
  if (data.documentLinks && data.documentLinks.length > 0) cleaned.documentLinks = data.documentLinks;
  if (data.faqs && data.faqs.length > 0) cleaned.faqs = data.faqs;
  if (data.cta) cleaned.cta = data.cta;
  if (data.source) cleaned.source = data.source;
  if (data.lastVerifiedAt) cleaned.lastVerifiedAt = data.lastVerifiedAt;
  return cleaned;
}

export function isCollegeItemFilled(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const c = raw as CollegeItemContent;
  if (c.paragraph && c.paragraph.replace(/<[^>]*>/g, " ").trim().length > 0) return true;
  if (Array.isArray(c.list) && c.list.length > 0) return true;
  if (Array.isArray(c.highlights) && c.highlights.length > 0) return true;
  if (Array.isArray(c.keyValue) && c.keyValue.length > 0) return true;
  if (Array.isArray(c.cards) && c.cards.length > 0) return true;
  if (c.table && Array.isArray(c.table.columns) && c.table.columns.length > 0 && Array.isArray(c.table.rows) && c.table.rows.length > 0) return true;
  if (Array.isArray(c.media) && c.media.length > 0) return true;
  if (Array.isArray(c.documentLinks) && c.documentLinks.length > 0) return true;
  if (Array.isArray(c.faqs) && c.faqs.length > 0) return true;
  if (c.cta && c.cta.label && c.cta.url) return true;
  return false;
}
