# DocMind AI

> A retrieval-augmented chatbot that answers questions from a documentation set — cited, not hallucinated.

**Live demo:** [docmind-ai-lake.vercel.app](https://docmind-ai-lake.vercel.app)

## What it does

Ask a question in plain language and DocMind retrieves the most relevant excerpts from a
knowledge base (a fictional SaaS product's docs, seeded in [`lib/documents.ts`](lib/documents.ts))
and answers using only those excerpts, with inline citations. You can also paste in your own
document from the sidebar and immediately ask questions against it.

## Architecture decisions

- **No vector DB.** Retrieval is TF-IDF + cosine similarity computed in-memory ([`lib/retrieval.ts`](lib/retrieval.ts)) — no embeddings API call, no Pinecone/pgvector account, and it's deterministic and unit-testable. At this corpus size, that's more reliable than it is a limitation.
- **Degrades gracefully.** Without an `ANTHROPIC_API_KEY`, the app runs in a clearly-labeled demo mode — it returns the top-ranked excerpt as an extractive answer instead of calling Claude. The app is fully functional with zero configuration; add a key to upgrade to generated answers.
- **Session-scoped custom docs.** Documents added at runtime live in a module-level singleton for the life of the serverless instance — enough to demo "bring your own doc" without needing a database for a portfolio piece.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Anthropic Claude · Vitest

## Running locally

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY for generated answers
npm run dev                  # http://localhost:3000
```

## Testing

```bash
npm test
```

Covers ranking correctness (right document wins for a given query), the no-match case, and
documents added after construction.

## Deploying

```bash
npm i -g vercel
vercel --prod
```

Set `ANTHROPIC_API_KEY` as a Vercel environment variable to enable full Claude-generated answers.

---

Built by **Ahmed Al-Madani**
