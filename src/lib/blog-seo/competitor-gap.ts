import { safeFetchPublicUrl } from "./ssrf-safe";
import type { CompetitorEntry, CompetitorGapData } from "./types";

function stripHtmlText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function analyzeCompetitorUrls(params: {
  topic: string;
  urls: string[];
  existing?: CompetitorGapData;
}): Promise<CompetitorGapData> {
  const now = new Date().toISOString();
  const cleanUrls = Array.from(
    new Set(params.urls.map((u) => u.trim()).filter(Boolean)),
  ).slice(0, 5);

  if (!cleanUrls.length) {
    return {
      dataStatus: "UNAVAILABLE",
      statusMessage:
        "No external search competitor API is connected, and no competing article URLs were supplied. Paste up to 5 public educational URLs to analyze headings, covered questions, and gaps (no rankings or traffic estimates are fabricated).",
      researchedAt: now,
      competitors: params.existing?.competitors || [],
      missingTopics: params.existing?.missingTopics || [],
      unansweredQuestions: params.existing?.unansweredQuestions || [],
      contentImprovements: params.existing?.contentImprovements || [
        "Include verified Odisha and India official source citations (OJEE, JoSAA, NIRF, UGC).",
        "Provide structured comparison tables and transparent academic-session qualifiers.",
      ],
      uniqueOpportunities: params.existing?.uniqueOpportunities || [],
      keywordOpportunities: params.existing?.keywordOpportunities || [],
      notes: params.existing?.notes || "",
    };
  }

  const analyzed: CompetitorEntry[] = [];
  const allHeadings = new Set<string>();
  const allQuestions = new Set<string>();

  for (const url of cleanUrls) {
    try {
      const res = await safeFetchPublicUrl(url, { timeoutMs: 7000, maxBytes: 400 * 1024 });
      if (!res.ok) continue;
      const html = res.bodyText;
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const pageTitle = stripHtmlText(titleMatch?.[1] || res.finalUrl).slice(0, 140);
      const headings = Array.from(
        html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi),
        (m) => stripHtmlText(m[1]),
      )
        .filter((h) => h.length >= 4 && h.length <= 120)
        .slice(0, 15);
      const questions = headings.filter((h) => /\?|^(how|what|which|when|why|where|is|can)\b/i.test(h));
      const formats: string[] = [];
      if (/<table\b/i.test(html)) formats.push("Comparison / Data Table");
      if (/<ul\b|<ol\b/i.test(html)) formats.push("Structured Lists");
      if (/faq|frequently asked/i.test(html)) formats.push("FAQ Section");

      headings.forEach((h) => allHeadings.add(h));
      questions.forEach((q) => allQuestions.add(q));

      analyzed.push({
        title: pageTitle || res.finalUrl,
        url: res.finalUrl,
        researchedAt: now,
        mainTopics: headings,
        commonQuestions: questions,
        contentFormats: formats.length ? formats : ["Standard Editorial Text"],
        missingTopics: [
          "Official citation verification dates",
          "Verified institutional links to college directory",
        ],
        unansweredQuestions: [
          "Exact category & domicile quota verification steps",
        ],
        opportunities: [
          "Embed direct verified Admission Here college & course comparison cards",
        ],
      });
    } catch {
      // Skip blocked or unreachable competitor URL cleanly without crashing.
    }
  }

  return {
    dataStatus: analyzed.length ? "AVAILABLE" : "UNAVAILABLE",
    statusMessage: analyzed.length
      ? `Analyzed ${analyzed.length} supplied public reference page(s) directly. Search engine positions and traffic estimates are not fabricated.`
      : "Supplied competitor URLs could not be reached or failed safety checks. No synthetic competitor data was created.",
    researchedAt: now,
    competitors: analyzed,
    missingTopics: [
      "Direct Odisha state counselling & OJEE/JoSAA official circular links",
      "Clear breakdown separating tuition vs hostel & mess fees",
      "Verified source publication and review timestamps",
    ],
    unansweredQuestions: Array.from(allQuestions).slice(0, 8),
    contentImprovements: [
      `Cover ${allHeadings.size} observed topic headings using clearer step-by-step student guidance.`,
      "Link directly to verified Admission Here college profiles, cutoffs, and placement tables.",
    ],
    uniqueOpportunities: [
      "Original comparison tables grounded in verified database records",
      "Interactive Key Takeaways + Table of Contents + Official Source Citations",
    ],
    keywordOpportunities: Array.from(allHeadings).slice(0, 10),
    notes: params.existing?.notes || "",
  };
}
