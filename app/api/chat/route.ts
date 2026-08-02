import { NextRequest, NextResponse } from "next/server";
import { getIndex } from "@/lib/store";
import { answerQuestion } from "@/lib/claude";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// This endpoint calls the Anthropic API, so it's rate limited per-IP to
// bound API spend and abuse potential.
const RATE_LIMIT = { limit: 10, windowMs: 60_000 }; // 10 requests/min

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(`chat:${getClientIp(request)}`, RATE_LIMIT);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "X-RateLimit-Limit": String(rate.limit),
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      }
    );
  }

  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";

  if (!question) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }
  if (question.length > 2000) {
    return NextResponse.json({ error: "question is too long" }, { status: 400 });
  }

  const chunks = getIndex().search(question, 3);
  const result = await answerQuestion(question, chunks);

  return NextResponse.json({
    answer: result.answer,
    mode: result.mode,
    sources: chunks.map((c) => ({ id: c.doc.id, title: c.doc.title, score: c.score })),
  });
}
