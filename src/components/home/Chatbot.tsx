"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, Send, Sparkles, Briefcase, Loader2, RotateCcw, ArrowUpRight } from "lucide-react";
import { renderMarkdown } from "@/lib/markdown";

type Source = { title: string; url: string };
type Msg = { role: "user" | "assistant"; text: string; sources?: Source[]; mode?: Mode };
type Mode = "chat" | "jd_match";

const SUGGESTIONS = [
  "What's his experience with Databricks and Spark?",
  "Summarise his strongest project",
  "Has he built data-quality checks in production?",
  "What does his AWS pipeline post cover?",
];

export default function Chatbot() {
  const [mode, setMode] = useState<Mode>("chat");
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const send = async (text = input) => {
    const q = text.trim();
    if (!q || busy) return;
    if (mode === "jd_match" && q.length < 80) return setError("Paste the full job description (at least a few lines).");
    setError("");
    setInput("");
    const history = msgs.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 2000) }));
    setMsgs((m) => [...m, { role: "user", text: q, mode }, { role: "assistant", text: "" }]);
    setBusy(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, question: q, history }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || "The assistant is unavailable right now.");
      }
      let sources: Source[] = [];
      try {
        sources = JSON.parse(decodeURIComponent(r.headers.get("X-Sources") || "[]"));
      } catch {}
      const reader = r.body!.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        setMsgs((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { ...copy[copy.length - 1], text: copy[copy.length - 1].text + chunk };
          return copy;
        });
      }
      setMsgs((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { ...copy[copy.length - 1], sources };
        return copy;
      });
    } catch (e) {
      setMsgs((m) => m.slice(0, -1));
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-elevated overflow-hidden shadow-2xl shadow-cyan-500/5">
      <div className="px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-cyan-500/10 via-transparent to-emerald-500/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 flex items-center justify-center text-slate-950">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Ask AI about me</h2>
            <p className="text-xs text-slate-400">Answers come from my CV, projects and blog posts, with sources.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-obsidian border border-slate-800 text-xs font-semibold">
            {([["chat", "Ask a question", Sparkles], ["jd_match", "Match a job", Briefcase]] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => { setMode(id); setError(""); }} className={`relative px-3 py-1.5 rounded-lg ${mode === id ? "text-slate-950" : "text-slate-400 hover:text-slate-200"}`}>
                {mode === id && <motion.span layoutId="chat-mode" className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400" />}
                <span className="relative inline-flex items-center gap-1.5"><Icon className="w-3.5 h-3.5" />{label}</span>
              </button>
            ))}
          </div>
          {msgs.length > 0 && (
            <button onClick={() => setMsgs([])} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800" title="New conversation">
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div ref={listRef} className="max-h-[480px] min-h-[160px] overflow-y-auto p-5 space-y-4">
        {msgs.length === 0 && (
          <div className="text-sm text-slate-400">
            {mode === "chat" ? (
              <>
                <p className="mb-3">Try one of these:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="px-3 py-1.5 rounded-full bg-obsidian border border-slate-800 hover:border-cyan-400/50 text-xs text-slate-300 hover:text-cyan-200 transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p>Recruiter? Paste a job description below. You&apos;ll get how my skills, experience and projects match each requirement, plus any gaps, with links to the evidence.</p>
            )}
          </div>
        )}
        <AnimatePresence initial={false}>
          {msgs.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={m.role === "user" ? "flex justify-end" : ""}>
              {m.role === "user" ? (
                <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border border-cyan-500/30 text-sm text-white whitespace-pre-wrap">
                  {m.mode === "jd_match" ? <span className="text-xs font-mono text-cyan-300 block mb-1">Job description</span> : null}
                  {m.mode === "jd_match" && m.text.length > 400 ? m.text.slice(0, 400) + "…" : m.text}
                </div>
              ) : (
                <div className="p-4 rounded-2xl rounded-tl-sm bg-obsidian border border-slate-800 text-sm">
                  {m.text ? (
                    <div className="prose-studio prose-chat" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text, { safe: true }) }} />
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Reading my CV and posts…</span>
                  )}
                  {!!m.sources?.length && (
                    <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-1.5">
                      <span className="text-[10px] font-mono uppercase text-slate-500 mr-1 self-center">Sources</span>
                      {m.sources.map((s) => (
                        <a key={s.url} href={s.url} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono text-cyan-300">
                          {s.title} <ArrowUpRight className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-4 border-t border-slate-800 bg-obsidian/60">
        {error && <p className="mb-2 text-xs text-rose-300">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            id="ask-input"
            value={input}
            onChange={(e) => { setInput(e.target.value); if (error) setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && mode === "chat") { e.preventDefault(); send(); } }}
            rows={mode === "jd_match" ? 5 : 1}
            maxLength={mode === "jd_match" ? 8000 : 1000}
            placeholder={mode === "chat" ? "Ask about my skills, experience, projects or posts…" : "Paste the job description here…"}
            className="flex-1 resize-none px-4 py-2.5 rounded-xl bg-elevated border border-slate-800 focus:border-cyan-500 text-sm text-white placeholder-slate-500 outline-none"
          />
          <button type="submit" disabled={busy || !input.trim()} className="p-3 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 disabled:opacity-50" aria-label="Send">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Questions are saved anonymously so I can improve the answers. Don&apos;t include personal details.</p>
      </form>
    </div>
  );
}
