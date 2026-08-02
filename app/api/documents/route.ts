import { NextRequest, NextResponse } from "next/server";
import { getIndex } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// Writes go into the shared in-memory index for the life of the serverless
// instance, so POST is rate limited per-IP to curb anyone spamming content
// into it.
const RATE_LIMIT = { limit: 10, windowMs: 60_000 }; // 10 requests/min

export async function GET() {
  const docs = getIndex()
    .list()
    .map((d) => ({ id: d.id, title: d.title, preview: d.content.slice(0, 120) + "…" }));
  return NextResponse.json({ documents: docs });
}

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(`documents:${getClientIp(request)}`, RATE_LIMIT);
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
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const content = typeof body?.content === "string" ? body.content.trim() : "";

  if (!title || !content) {
    return NextResponse.json({ error: "title and content are required" }, { status: 400 });
  }
  if (content.length > 8000) {
    return NextResponse.json({ error: "content is too long (max 8000 characters)" }, { status: 400 });
  }

  const id = `custom-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  getIndex().add({ id, title, content });

  return NextResponse.json({ id, title }, { status: 201 });
}
