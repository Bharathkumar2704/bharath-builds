import Link from "next/link";
import { ArrowLeft, MessageSquareText, Mail, Briefcase } from "lucide-react";
import { selectRows } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

type Q = { id: number; created_at: string; mode: string; question: string; sources: string[] };
type M = { id: number; created_at: string; name: string; email: string; message: string };

const fmt = (d: string) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function Insights() {
  let questions: Q[] | null = null;
  let messages: M[] | null = null;
  let error = "";
  try {
    [questions, messages] = await Promise.all([
      selectRows<Q>("chat_questions", "select=*&order=created_at.desc&limit=200"),
      selectRows<M>("contact_messages", "select=*&order=created_at.desc&limit=100"),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href="/studio" className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-cyan-300 mb-6">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Studio
      </Link>
      <h1 className="text-2xl font-extrabold text-white">Insights</h1>
      <p className="text-sm text-slate-400 mt-1">What visitors ask the chatbot, and messages from the contact form. Page views are in Vercel → Analytics.</p>

      {questions === null && !error && (
        <div className="mt-6 px-4 py-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-sm text-amber-200">
          Add <code>SUPABASE_SERVICE_ROLE_KEY</code> in Vercel to read the logs here (Supabase → Project settings → API keys → secret key). Until then you can view them in the Supabase Table Editor.
        </div>
      )}
      {error && <div className="mt-6 px-4 py-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-sm text-rose-200">{error}</div>}

      {messages && (
        <section className="mt-8">
          <h2 className="text-sm font-mono uppercase text-cyan-400 flex items-center gap-2 mb-3"><Mail className="w-4 h-4" /> Contact messages ({messages.length})</h2>
          <div className="space-y-2">
            {messages.length === 0 && <p className="text-sm text-slate-500">No messages yet.</p>}
            {messages.map((m) => (
              <div key={m.id} className="p-4 rounded-xl bg-elevated border border-slate-800">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">{m.name} · <a className="text-cyan-300" href={`mailto:${m.email}`}>{m.email}</a></span>
                  <span className="font-mono text-slate-500">{fmt(m.created_at)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap">{m.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {questions && (
        <section className="mt-8">
          <h2 className="text-sm font-mono uppercase text-cyan-400 flex items-center gap-2 mb-3"><MessageSquareText className="w-4 h-4" /> Chatbot questions ({questions.length})</h2>
          <div className="space-y-2">
            {questions.length === 0 && <p className="text-sm text-slate-500">No questions yet.</p>}
            {questions.map((q) => (
              <div key={q.id} className="p-3 rounded-xl bg-elevated border border-slate-800">
                <div className="flex justify-between gap-2 text-[11px] font-mono text-slate-500">
                  <span className={q.mode === "jd_match" ? "text-emerald-300 inline-flex items-center gap-1" : ""}>{q.mode === "jd_match" ? <><Briefcase className="w-3 h-3" /> Job match</> : "Question"}</span>
                  <span>{fmt(q.created_at)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-200 whitespace-pre-wrap line-clamp-4">{q.question}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
