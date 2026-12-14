import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import {
  exportKeywordsCsv,
  parseImportedKeywords,
  researchSeoKeywords,
} from "@/lib/blog-seo/keyword-research";
import { KEYWORD_CATEGORIES, KeywordItemSchema } from "@/lib/blog-seo/types";

export const runtime = "nodejs";

const RequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("research"),
    topic: z.string().trim().min(2).max(200),
    primaryKeyword: z.string().max(150).optional(),
    targetAudience: z.string().max(200).optional(),
    targetLocation: z.string().max(200).optional(),
    academicYear: z.string().max(30).optional(),
    existingKeywords: z.array(KeywordItemSchema).max(500).optional(),
  }),
  z.object({
    action: z.literal("regenerateCategory"),
    category: z.enum(KEYWORD_CATEGORIES.map((c) => c.key) as [string, ...string[]]),
    topic: z.string().trim().min(2).max(200),
    primaryKeyword: z.string().max(150).optional(),
    targetAudience: z.string().max(200).optional(),
    targetLocation: z.string().max(200).optional(),
    academicYear: z.string().max(30).optional(),
    existingKeywords: z.array(KeywordItemSchema).max(500).optional(),
  }),
  z.object({
    action: z.literal("importCsv"),
    text: z.string().min(1).max(100000),
    defaultGeography: z.string().max(80).default("India"),
  }),
  z.object({
    action: z.literal("exportCsv"),
    items: z.array(KeywordItemSchema).max(1000),
  }),
]);

export async function POST(request: NextRequest) {
  const access = await checkAdminAccess("blogs");
  if (!access.allowed) {
    return NextResponse.json({ error: "Blog access required." }, { status: 403 });
  }
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }

  try {
    const parsed = RequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid keyword research request." }, { status: 400 });
    }

    const body = parsed.data;
    if (body.action === "research") {
      const result = await researchSeoKeywords({
        topic: body.topic,
        primaryKeyword: body.primaryKeyword,
        targetAudience: body.targetAudience,
        targetLocation: body.targetLocation,
        academicYear: body.academicYear,
        existingKeywords: body.existingKeywords,
      });
      return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    }

    if (body.action === "regenerateCategory") {
      const result = await researchSeoKeywords({
        topic: body.topic,
        primaryKeyword: body.primaryKeyword,
        targetAudience: body.targetAudience,
        targetLocation: body.targetLocation,
        academicYear: body.academicYear,
        categoryOnly: body.category as any,
        existingKeywords: body.existingKeywords,
      });
      return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    }

    if (body.action === "importCsv") {
      const result = parseImportedKeywords(body.text, body.defaultGeography);
      return NextResponse.json(result);
    }

    const csv = exportKeywordsCsv(body.items);
    return NextResponse.json({ csv });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Keyword research failed." },
      { status: 500 },
    );
  }
}
