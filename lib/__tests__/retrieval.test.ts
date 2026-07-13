import { describe, it, expect } from "vitest";
import { RetrievalIndex } from "../retrieval";
import { seedDocuments } from "../documents";

describe("RetrievalIndex", () => {
  it("ranks the most relevant document first", () => {
    const index = new RetrievalIndex(seedDocuments);
    const results = index.search("What does the Team plan cost per seat?", 3);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].doc.id).toBe("pricing");
  });

  it("ranks SSO questions to the auth document", () => {
    const index = new RetrievalIndex(seedDocuments);
    const results = index.search("How do I set up SAML SSO with Okta?", 3);
    expect(results[0].doc.id).toBe("auth");
  });

  it("returns no results for completely unrelated queries", () => {
    const index = new RetrievalIndex(seedDocuments);
    const results = index.search("zzz qqq xkcd nonsense gibberish", 3);
    expect(results).toHaveLength(0);
  });

  it("picks up documents added after construction", () => {
    const index = new RetrievalIndex(seedDocuments);
    index.add({ id: "custom", title: "Refund Policy", content: "Refunds are processed within 5 business days of request." });
    const results = index.search("How long do refunds take?", 3);
    expect(results[0].doc.id).toBe("custom");
  });

  it("caps results at k", () => {
    const index = new RetrievalIndex(seedDocuments);
    const results = index.search("plan account data settings", 2);
    expect(results.length).toBeLessThanOrEqual(2);
  });
});
