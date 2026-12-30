import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const colleges = await db.college.findMany({
    where: { isPublished: true },
    select: { name: true, slug: true, city: true, state: true, nirfRank: true },
    orderBy: { nirfRank: "asc" },
  });

  const blogs = await db.blogPost.findMany({
    where: { status: "PUBLISHED", showOnWebsiteBlog: true },
    select: { title: true, slug: true, category: true },
    orderBy: { publishedAt: "desc" },
    take: 20,
  });

  const exams = await db.exam.findMany({
    select: { name: true, slug: true, stream: true },
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://admissionhere.in";

  const content = `# Admission Here LLM Manifest & Machine-Readable Directory
> Admission Here is a private educational information platform helping students in Odisha, Bihar, Jharkhand, and India explore colleges, courses, fees, cutoffs, and admissions.

## Core Discovery Endpoints
- Homepage: ${baseUrl}/
- College Directory: ${baseUrl}/colleges
${exams[0] ? `- Algorithmic Predictor: ${baseUrl}/college-predictor/${exams[0].slug}\n` : ""}- Editorial & Live News: ${baseUrl}/blog
- Extended Full Knowledge Feed: ${baseUrl}/llms-full.txt

## Featured Colleges & Cutoffs
${colleges
  .map(
    (c) =>
      `- [${c.name} (${c.city}, ${c.state})](#nirf-${c.nirfRank || "na"}): ${baseUrl}/college/${c.slug}`
  )
  .join("\n")}

## Entrance Exams
${exams.map((e) => `- [${e.name} (${e.stream})]: ${baseUrl}/exams/${e.slug}`).join("\n")}

## Editorial Articles & Cutoff Analyses
${blogs.map((b) => `- [${b.title}]: ${baseUrl}/blog/${b.slug}`).join("\n")}

## API Access for AI Agents
- POST ${baseUrl}/api/v1/search/hybrid?q={query}
- POST ${baseUrl}/api/v1/predictor (JSON: examSlug, rank, category, quota)
- POST ${baseUrl}/api/v1/ai/counselor (JSON: query, profile)
`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

