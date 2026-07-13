import { NextRequest, NextResponse } from "next/server";
import { getIndex } from "@/lib/store";

export async function GET() {
  const docs = getIndex()
    .list()
    .map((d) => ({ id: d.id, title: d.title, preview: d.content.slice(0, 120) + "…" }));
  return NextResponse.json({ documents: docs });
}

export async function POST(request: NextRequest) {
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
