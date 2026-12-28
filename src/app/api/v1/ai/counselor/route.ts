import { createHmac, timingSafeEqual } from "node:crypto";
import { isSameSiteRequest } from "@/lib/security";
import { auth } from "@/lib/auth/config";
import { authRequestAddress, consumeAuthAttempt } from "@/lib/auth/throttle";
import { NextRequest, NextResponse } from "next/server";
import { retrieveCounselingContext } from "@/lib/ai/rag-counselor";
import { z } from "zod";

const GUEST_FREE_CHAT_LIMIT = 6;
const GUEST_COOKIE_NAME = "ah_ai_guest";

function getCookieSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "development-only-ai-counselor-guest-secret"
  );
}

function signGuestCount(count: number): string {
  const payload = String(count);
  const sig = createHmac("sha256", getCookieSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function readGuestCount(req: NextRequest): number {
  const raw = req.cookies.get(GUEST_COOKIE_NAME)?.value;
  if (!raw) return 0;
  const parts = raw.split(".");
  if (parts.length !== 2) return 0;
  const count = Number(parts[0]);
  if (!Number.isInteger(count) || count < 0 || count > 100) return 0;
  const expectedSig = createHmac("sha256", getCookieSecret())
    .update(String(count))
    .digest("hex");
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return 0;
  return count;
}

const CounselorRequestSchema = z.object({
  query: z.string().trim().min(1, "Query is required").max(2000),
  profile: z
    .object({
      studentName: z.string().optional(),
      targetStream: z.string().optional(),
      targetDegree: z.string().optional(),
      entranceExam: z.string().optional(),
      rankOrPercentile: z.number().finite().min(0).max(100000000).optional(),
      category: z.string().optional(),
      homeState: z.string().optional(),
      budgetInr: z.number().finite().positive().optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  const signedIn = Boolean(session?.user?.id);
  const guestUsed = signedIn ? 0 : Math.min(GUEST_FREE_CHAT_LIMIT, readGuestCount(req));
  return NextResponse.json(
    {
      signedIn,
      guestUsed,
      guestLimit: GUEST_FREE_CHAT_LIMIT,
      guestRemaining: signedIn ? null : Math.max(0, GUEST_FREE_CHAT_LIMIT - guestUsed),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameSiteRequest(req)) {
      return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
    }

    const session = await auth();
    const signedIn = Boolean(session?.user?.id);
    const currentGuestCount = signedIn ? 0 : readGuestCount(req);

    if (!signedIn) {
      if (currentGuestCount >= GUEST_FREE_CHAT_LIMIT) {
        return NextResponse.json(
          {
            error: `You have used your ${GUEST_FREE_CHAT_LIMIT} free AI counselor chats. Sign in to continue chatting.`,
            requiresAuth: true,
            guestUsed: GUEST_FREE_CHAT_LIMIT,
            guestLimit: GUEST_FREE_CHAT_LIMIT,
            guestRemaining: 0,
          },
          { status: 401, headers: { "Cache-Control": "private, no-store" } },
        );
      }

      const ipLimit = await consumeAuthAttempt(
        "ai-guest-chat",
        authRequestAddress(req),
        24,
        24 * 60 * 60 * 1000,
      );
      if (!ipLimit.allowed) {
        return NextResponse.json(
          {
            error: "Free guest limit reached. Please sign in to continue chatting.",
            requiresAuth: true,
            guestUsed: GUEST_FREE_CHAT_LIMIT,
            guestLimit: GUEST_FREE_CHAT_LIMIT,
            guestRemaining: 0,
          },
          { status: 401, headers: { "Cache-Control": "private, no-store" } },
        );
      }
    }

    const body = await req.json();
    const parsed = CounselorRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const { query, profile } = parsed.data;

    // 1. Retrieve RAG grounded context from PostgreSQL
    const context = await retrieveCounselingContext(query, profile);

    // 2. Structured Counselor Reasoning Engine
    const relevantCollegeSummaries = context.colleges
      .map(
        (c) =>
          `• **${c.name}** (${c.city}, ${c.state}) | NIRF Rank: #${c.nirfRank || "Unranked"} | Rating: ${c.rating}/5.0\n` +
          `  Courses: ${c.courses.map((cr) => `${cr.name} (Fees: ${cr.fees == null ? "Not published" : `₹${(cr.fees / 100000).toFixed(2)}L`})`).join(", ")}\n` +
          (c.latestPlacement
            ? `  Placement: Average ${c.latestPlacement.averagePackage == null ? "Not reported" : `₹${(c.latestPlacement.averagePackage / 100000).toFixed(1)} LPA`}, Highest ${c.latestPlacement.highestPackage == null ? "Not reported" : `₹${(c.latestPlacement.highestPackage / 100000).toFixed(1)} LPA`}`
            : ""),
      )
      .join("\n\n");

    const answer =
      `College information for: ${query}\n\n` +
      (context.colleges.length
        ? relevantCollegeSummaries
        : "No published colleges match these filters. Try another location, course, or budget.") +
      "\n\nThese are database matches, not confirmed admission offers. Use the college predictor to compare your exam rank or percentile with recorded cutoffs. Home-state eligibility and seat allocation rules depend on the institution and counseling authority. Check the college's current admission document before applying.";

    const nextGuestCount = signedIn ? 0 : currentGuestCount + 1;
    const response = NextResponse.json({
      success: true,
      answer,
      groundedCollegesCount: context.colleges.length,
      colleges: context.colleges,
      signedIn,
      guestUsed: signedIn ? null : nextGuestCount,
      guestLimit: signedIn ? null : GUEST_FREE_CHAT_LIMIT,
      guestRemaining: signedIn
        ? null
        : Math.max(0, GUEST_FREE_CHAT_LIMIT - nextGuestCount),
    });

    if (!signedIn) {
      response.cookies.set(GUEST_COOKIE_NAME, signGuestCount(nextGuestCount), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch (error) {
    console.error("AI Counselor API error:", error);
    return NextResponse.json(
      { error: "Counselor service error. Please try again." },
      { status: 500 },
    );
  }
}
