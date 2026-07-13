import type { Doc } from "./documents";

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "to", "of", "in", "on", "for", "and", "or", "but", "with", "at", "by",
  "this", "that", "it", "its", "as", "from", "do", "does", "did", "can",
  "will", "would", "should", "could", "what", "how", "when", "where",
  "who", "why", "i", "you", "we", "they", "my", "your", "our",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

/** Pure TF-IDF + cosine similarity search — no vector DB or embedding API required. */
export class RetrievalIndex {
  private docs: Doc[] = [];
  private docTokens: Map<string, string[]> = new Map();
  private idf: Map<string, number> = new Map();

  constructor(docs: Doc[]) {
    this.addAll(docs);
  }

  addAll(docs: Doc[]) {
    for (const d of docs) {
      this.docs.push(d);
      this.docTokens.set(d.id, tokenize(`${d.title} ${d.content}`));
    }
    this.rebuildIdf();
  }

  add(doc: Doc) {
    this.addAll([doc]);
  }

  list(): Doc[] {
    return [...this.docs];
  }

  private rebuildIdf() {
    const df = new Map<string, number>();
    for (const tokens of this.docTokens.values()) {
      for (const term of new Set(tokens)) {
        df.set(term, (df.get(term) ?? 0) + 1);
      }
    }
    const n = this.docs.length || 1;
    this.idf = new Map(
      [...df.entries()].map(([term, count]) => [term, Math.log((n + 1) / (count + 1)) + 1])
    );
  }

  private vectorize(tokens: string[]): Map<string, number> {
    const tf = termFrequency(tokens);
    const vec = new Map<string, number>();
    for (const [term, freq] of tf) {
      const weight = freq * (this.idf.get(term) ?? Math.log(2));
      vec.set(term, weight);
    }
    return vec;
  }

  private static cosine(a: Map<string, number>, b: Map<string, number>): number {
    let dot = 0;
    for (const [term, weight] of a) {
      const other = b.get(term);
      if (other) dot += weight * other;
    }
    const magA = Math.sqrt([...a.values()].reduce((s, v) => s + v * v, 0));
    const magB = Math.sqrt([...b.values()].reduce((s, v) => s + v * v, 0));
    if (magA === 0 || magB === 0) return 0;
    return dot / (magA * magB);
  }

  /** Returns the top-k most relevant documents for a query, ranked by cosine similarity. */
  search(query: string, k = 3): Array<{ doc: Doc; score: number }> {
    const queryVec = this.vectorize(tokenize(query));
    const scored = this.docs.map((doc) => ({
      doc,
      score: RetrievalIndex.cosine(queryVec, this.vectorize(this.docTokens.get(doc.id)!)),
    }));
    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}
