import { RetrievalIndex } from "./retrieval";
import { seedDocuments } from "./documents";

// Module-scope singleton: persists for the lifetime of a serverless instance.
// Custom docs added at runtime are demo/session-scoped, not durably persisted.
const globalForIndex = globalThis as unknown as { __docmindIndex?: RetrievalIndex };

export function getIndex(): RetrievalIndex {
  if (!globalForIndex.__docmindIndex) {
    globalForIndex.__docmindIndex = new RetrievalIndex(seedDocuments);
  }
  return globalForIndex.__docmindIndex;
}
