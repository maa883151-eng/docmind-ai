import type { Doc } from "./documents";

export type ChatAnswer = {
  answer: string;
  mode: "claude" | "demo";
};

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5";

function buildSystemPrompt(chunks: Array<{ doc: Doc; score: number }>): string {
  const context = chunks
    .map((c, i) => `[${i + 1}] ${c.doc.title}\n${c.doc.content}`)
    .join("\n\n");
  return `You are DocMind, a support assistant that answers questions using ONLY the
documentation excerpts provided below. Cite sources inline like [1], [2] matching the
excerpt numbers. If the excerpts don't contain the answer, say so plainly instead of
guessing.

--- Documentation excerpts ---
${context}`;
}

/** Extractive fallback used when no ANTHROPIC_API_KEY is configured, so the app is
 * fully functional out of the box in a clearly-labeled demo mode. */
function demoAnswer(question: string, chunks: Array<{ doc: Doc; score: number }>): ChatAnswer {
  if (chunks.length === 0) {
    return {
      mode: "demo",
      answer:
        "I couldn't find anything in the knowledge base that matches that question. Try asking about pricing, authentication, the API, billing, or data export.",
    };
  }
  const top = chunks[0].doc;
  const sentences = top.content.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  return {
    mode: "demo",
    answer: `${sentences} [1]\n\n(Demo mode: no ANTHROPIC_API_KEY configured, so this is the most relevant excerpt from "${top.title}" rather than a generated answer. Add an API key to enable full Claude-generated responses.)`,
  };
}

export async function answerQuestion(
  question: string,
  chunks: Array<{ doc: Doc; score: number }>
): Promise<ChatAnswer> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return demoAnswer(question, chunks);

  try {
    const res = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        system: buildSystemPrompt(chunks),
        messages: [{ role: "user", content: question }],
      }),
    });

    if (!res.ok) {
      return demoAnswer(question, chunks);
    }

    const data = await res.json();
    const text = data.content?.[0]?.text?.trim();
    if (!text) return demoAnswer(question, chunks);
    return { mode: "claude", answer: text };
  } catch {
    return demoAnswer(question, chunks);
  }
}
