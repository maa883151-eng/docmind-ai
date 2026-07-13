"use client";

import { useEffect, useRef, useState } from "react";

type Source = { id: string; title: string; score: number };
type Message = {
  role: "user" | "assistant";
  text: string;
  mode?: "claude" | "demo";
  sources?: Source[];
};
type DocSummary = { id: string; title: string; preview: string };

const SUGGESTIONS = [
  "What are the pricing plans?",
  "How does SSO work?",
  "What are the API rate limits?",
  "How long is deleted data kept?",
];

export default function Home() {
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [addDocError, setAddDocError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadDocs = async () => {
    const res = await fetch("/api/documents");
    const data = await res.json();
    setDocs(data.documents ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (!cancelled) setDocs(data.documents ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const ask = async (question: string) => {
    if (!question.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((m) => [...m, { role: "assistant", text: data.error ?? "Something went wrong." }]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", text: data.answer, mode: data.mode, sources: data.sources },
        ]);
      }
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Network error — please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const addDoc = async () => {
    setAddDocError(null);
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: newTitle, content: newContent }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAddDocError(data.error ?? "Failed to add document.");
      return;
    }
    setNewTitle("");
    setNewContent("");
    setShowAddDoc(false);
    loadDocs();
  };

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">DocMind AI</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Ask questions about a documentation set — answers are retrieved and cited, not hallucinated.
        </p>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden md:flex w-72 flex-col border-r border-zinc-200 dark:border-zinc-800 p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Knowledge base</h2>
            <button
              onClick={() => setShowAddDoc((s) => !s)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {showAddDoc ? "Cancel" : "+ Add doc"}
            </button>
          </div>

          {showAddDoc && (
            <div className="mb-4 flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Title"
                className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-sm"
              />
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Paste document text…"
                rows={4}
                className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-sm"
              />
              {addDocError && <p className="text-xs text-red-600">{addDocError}</p>}
              <button
                onClick={addDoc}
                className="rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm py-1.5 hover:opacity-90"
              >
                Save document
              </button>
              <p className="text-[11px] text-zinc-400">
                Demo storage — added docs live for this server instance only.
              </p>
            </div>
          )}

          <ul className="flex flex-col gap-2">
            {docs.map((d) => (
              <li key={d.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-2">
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{d.title}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">{d.preview}</p>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
            {messages.length === 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Try asking:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => ask(s)}
                      className="rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-xl rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  {m.text}
                  {m.role === "assistant" && (m.sources?.length ?? 0) > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.mode && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            m.mode === "claude"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                          }`}
                        >
                          {m.mode === "claude" ? "Claude" : "Demo mode"}
                        </span>
                      )}
                      {m.sources!.map((s) => (
                        <span
                          key={s.id}
                          className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-600 dark:text-zinc-400"
                        >
                          {s.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm text-zinc-400">
                  Thinking…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="border-t border-zinc-200 dark:border-zinc-800 p-4 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about pricing, auth, the API, billing…"
              className="flex-1 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-5 py-2 text-sm font-medium disabled:opacity-40"
            >
              Send
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}
