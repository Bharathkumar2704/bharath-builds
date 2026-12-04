"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Loader2, X, Check, FileText, Sparkles, Briefcase, GraduationCap, AlertTriangle } from "lucide-react";
import type { Profile } from "@/lib/profile";

type Phase = "reading" | "review" | "saving" | "done" | "error";

/** Owner-only flow: new CV → AI rewrites the About section → preview → publish. */
export function useCvUpdater() {
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("reading");
  const [proposal, setProposal] = useState<Profile | null>(null);
  const [note, setNote] = useState("");

  const start = async (f: File) => {
    if (f.type !== "application/pdf") return alertish("Choose a PDF file.");
    setFile(f);
    setPhase("reading");
    setProposal(null);
    setNote("");
    try {
      const fd = new FormData();
      fd.append("file", f);
      const r = await fetch("/api/studio/cv?step=analyze", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setProposal(j.proposal);
      setNote(j.reason || "");
      setPhase("review");
    } catch (e) {
      setNote((e as Error).message);
      setPhase("error");
    }
  };

  const apply = async (withProfile: boolean) => {
    if (!file) return;
    setPhase("saving");
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (withProfile && proposal) fd.append("profile", JSON.stringify(proposal));
      const r = await fetch("/api/studio/cv?step=apply", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setNote(j.profileUpdated ? "CV and About section published." : "CV published.");
      setPhase("done");
    } catch (e) {
      setNote((e as Error).message);
      setPhase("error");
    }
  };

  const close = () => setFile(null);
  function alertish(msg: string) {
    setFile(new File([], "x"));
    setNote(msg);
    setPhase("error");
  }

  const modal = (
    <AnimatePresence>
      {file && (
        <motion.div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-elevated border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-white">
                <FileText className="w-4 h-4 text-cyan-400" /> Update CV
              </div>
              {phase !== "saving" && phase !== "reading" && (
                <button onClick={close} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-sm">
              {phase === "reading" && (
                <div className="py-12 text-center text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-cyan-400 mb-3" />
                  Reading your CV and rewriting your About section…
                </div>
              )}
              {phase === "saving" && (
                <div className="py-12 text-center text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400 mb-3" />
                  Publishing…
                </div>
              )}
              {phase === "done" && (
                <div className="py-10 text-center">
                  <Check className="w-8 h-8 mx-auto text-emerald-400 mb-3" />
                  <div className="text-white font-semibold">{note}</div>
                  <p className="text-slate-400 mt-1">The site rebuilds in about a minute. Refresh this page after that to see the changes.</p>
                </div>
              )}
              {phase === "error" && (
                <div className="py-10 text-center">
                  <AlertTriangle className="w-8 h-8 mx-auto text-rose-400 mb-3" />
                  <div className="text-rose-200">{note}</div>
                </div>
              )}
              {phase === "review" && !proposal && (
                <div className="py-6">
                  <p className="text-amber-200 mb-2">{note}</p>
                  <p className="text-slate-400">You can still publish the new CV file. The chatbot will use it; the About section stays as it is.</p>
                </div>
              )}
              {phase === "review" && proposal && <Preview p={proposal} />}
            </div>

            {phase === "review" && (
              <div className="px-5 py-4 border-t border-slate-800 flex flex-wrap items-center justify-end gap-2">
                <button onClick={close} className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white">Cancel</button>
                <button onClick={() => apply(false)} className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200">
                  Publish CV only
                </button>
                {proposal && (
                  <button onClick={() => apply(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-bold">
                    <Sparkles className="w-3.5 h-3.5" /> Publish CV + update About
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { start, modal };
}

function Preview({ p }: { p: Profile }) {
  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-400">
        Check this against your CV. Your name, photos, links and the &ldquo;open to work&rdquo; badge stay as they are.
      </p>
      <div>
        <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1">Intro</div>
        <div className="text-white font-semibold">{p.headline}</div>
        <div className="text-slate-300 mt-1">{p.intro}</div>
        <div className="text-xs font-mono text-slate-500 mt-1">{p.title} · {p.location}</div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {p.stats.map((s) => (
          <div key={s.label} className="p-2.5 rounded-xl bg-obsidian border border-slate-800">
            <div className="text-lg font-extrabold text-white">{s.value}</div>
            <div className="text-[10px] font-mono uppercase text-slate-400">{s.label}</div>
          </div>
        ))}
      </div>
      <div>
        <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1">About</div>
        {p.about.map((a, i) => (
          <p key={i} className="text-slate-300 mb-1.5">{a}</p>
        ))}
      </div>
      <div>
        <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1.5">Skills</div>
        <div className="space-y-1.5">
          {p.skills.map((g) => (
            <div key={g.group} className="text-xs">
              <span className="text-white font-semibold">{g.group}: </span>
              <span className="text-slate-300">{g.items.join(", ")}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1.5">Timeline</div>
        <div className="space-y-2">
          {p.experience.map((x, i) => (
            <div key={i} className="p-3 rounded-xl bg-obsidian border border-slate-800">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-white font-semibold inline-flex items-center gap-1.5">
                  {/msc|bachelor|master|degree|university/i.test(x.role + x.company) ? <GraduationCap className="w-3.5 h-3.5 text-emerald-400" /> : <Briefcase className="w-3.5 h-3.5 text-cyan-400" />}
                  {x.role} · <span className="text-slate-400 font-normal">{x.company}</span>
                </span>
                <span className="text-xs font-mono text-slate-500">{x.period}</span>
              </div>
              <ul className="mt-1.5 list-disc pl-5 text-xs text-slate-300 space-y-0.5">
                {x.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {!!p.certifications.length && (
        <div>
          <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1">Certifications</div>
          <ul className="text-xs text-slate-300 list-disc pl-5">
            {p.certifications.map((c) => (
              <li key={c.name}>{c.name} <span className="text-slate-500">({c.issuer})</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
