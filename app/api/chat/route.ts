import { NextRequest, NextResponse } from "next/server";
import { getIndex } from "@/lib/store";
import { answerQuestion } from "@/lib/claude";

export async function POST(request: NextRequest) {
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
