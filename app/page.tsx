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
    <div className="flex flex-1 flex-col bg-[#0b0b11] text-zinc-100">
      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden md:flex w-80 flex-col border-r border-white/[0.06] p-6 overflow-y-auto">
          <div className="flex items-center gap-2.5 mb-8">
            <div className="h-8 w-8 rounded-[9px] bg-gradient-to-br from-violet-500 to-blue-500" />
            <p className="text-[15px] font-semibold text-zinc-50">DocMind AI</p>
          </div>

          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-semibold tracking-wider text-zinc-500">KNOWLEDGE BASE</h2>
            <button
              onClick={() => setShowAddDoc((s) => !s)}
              className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/[0.12]"
            >
              {showAddDoc ? "Cancel" : "+ Add"}
            </button>
          </div>

          {showAddDoc && (
            <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Title"
                className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500"
              />
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Paste document text…"
                rows={4}
                className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500"
              />
              {addDocError && <p className="text-xs text-red-400">{addDocError}</p>}
              <button
                onClick={addDoc}
                className="rounded-lg bg-gradient-to-r from-violet-500 to-blue-500 text-white text-sm font-medium py-1.5 hover:opacity-90"
              >
                Save document
              </button>
              <p className="text-[11px] text-zinc-500">
                Demo storage — added docs live for this server instance only.
              </p>
            </div>
          )}

          <ul className="flex flex-col gap-2.5">
            {docs.map((d) => (
              <li
                key={d.id}
                className="rounded-[14px] border border-white/[0.07] bg-white/[0.04] p-3.5"
              >
                <p className="text-[13px] font-semibold text-zinc-100">{d.title}</p>
                <p className="mt-1 text-[11.5px] text-zinc-500 line-clamp-2">{d.preview}</p>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-10 py-8 flex flex-col gap-5">
            <div>
              <h1 className="text-2xl font-semibold text-zinc-50">Ask about Orbit</h1>
              <p className="mt-1 text-[13.5px] text-zinc-500">
                Answers are retrieved from your docs and cited — never guessed.
              </p>
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="rounded-full border border-white/[0.1] px-3.5 py-1.5 text-sm text-zinc-300 hover:bg-white/[0.06]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-xl rounded-2xl px-4.5 py-3 text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-violet-500 to-blue-500 text-white"
                      : "border border-white/[0.08] bg-white/[0.05] text-zinc-100"
                  }`}
                >
                  {m.text}
                  {m.role === "assistant" && (m.sources?.length ?? 0) > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.mode && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            m.mode === "claude"
                              ? "bg-emerald-400/15 text-emerald-300"
                              : "bg-amber-400/15 text-amber-300"
                          }`}
                        >
                          {m.mode === "claude" ? "Claude" : "Demo mode"}
                        </span>
                      )}
                      {m.sources!.map((s) => (
                        <span
                          key={s.id}
                          className="rounded-full bg-violet-500/[0.18] px-2.5 py-0.5 text-[10px] font-medium text-violet-300"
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
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] px-4.5 py-3 text-sm text-zinc-500">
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
            className="p-6 flex gap-3"
          >
            <div className="flex flex-1 items-center gap-3 rounded-full border border-white/[0.1] bg-white/[0.05] pl-5 pr-1.5 py-1.5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about pricing, auth, the API, billing…"
                className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="rounded-full bg-gradient-to-r from-violet-500 to-blue-500 text-white px-5 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
