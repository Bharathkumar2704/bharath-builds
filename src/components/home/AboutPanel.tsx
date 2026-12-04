"use client";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Download, FileText, Briefcase, GraduationCap, Award, Upload, Loader2, Eye, EyeOff } from "lucide-react";
import { profile } from "@/lib/profile";
import Reveal from "../Reveal";
import Social from "../Social";
import Chatbot from "./Chatbot";
import ContactForm from "./ContactForm";

export default function AboutPanel({ owner }: { owner: boolean }) {
  const [showCv, setShowCv] = useState(false);
  const [cvBusy, setCvBusy] = useState(false);
  const [cvMsg, setCvMsg] = useState("");
  const cvRef = useRef<HTMLInputElement>(null);

  const replaceCv = async (file: File) => {
    if (file.type !== "application/pdf") return setCvMsg("Choose a PDF file.");
    setCvBusy(true);
    setCvMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/studio/cv", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setCvMsg("CV replaced. The site and the chatbot update after the redeploy (about a minute).");
    } catch (e) {
      setCvMsg(`Upload failed: ${(e as Error).message}`);
    } finally {
      setCvBusy(false);
    }
  };

  return (
    <div className="space-y-14">
      {/* Bio */}
      <section className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-10 items-start">
        <Reveal>
          <div className="relative group">
            <div className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-cyan-400/30 to-emerald-400/30 blur-xl opacity-60 group-hover:opacity-100 transition-opacity" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.portrait} alt={profile.name} className="relative w-full max-w-[320px] mx-auto rounded-3xl border border-slate-700 object-cover aspect-[4/5]" />
          </div>
        </Reveal>
        <div>
          <Reveal>
            <div className="text-xs font-mono text-cyan-400 mb-2">// ABOUT ME</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">{profile.name}</h2>
            <p className="mt-1 font-mono text-sm text-emerald-300">{profile.title} · {profile.location}</p>
          </Reveal>
          <div className="mt-5 space-y-4 text-slate-300 leading-relaxed">
            {profile.about.map((p, i) => (
              <Reveal key={i} delay={0.05 * i}>
                <p>{p}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.15}>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href={profile.cv} download className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-sm font-bold hover:-translate-y-0.5 transition-all">
                <Download className="w-4 h-4" /> Download CV
              </a>
              <button onClick={() => setShowCv((v) => !v)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-slate-200">
                {showCv ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} {showCv ? "Hide CV" : "View CV"}
              </button>
              {owner && (
                <>
                  <button onClick={() => cvRef.current?.click()} disabled={cvBusy} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-semibold disabled:opacity-60">
                    {cvBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Replace CV
                  </button>
                  <input ref={cvRef} type="file" accept="application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) replaceCv(f); e.target.value = ""; }} />
                </>
              )}
              <Social withEmail />
            </div>
            {cvMsg && <p className="mt-3 text-xs text-emerald-300">{cvMsg}</p>}
          </Reveal>
        </div>
      </section>

      {showCv && (
        <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
          <div className="rounded-2xl border border-slate-800 overflow-hidden bg-white">
            <iframe src={`${profile.cv}#view=FitH`} title="CV" className="w-full h-[80vh]" />
          </div>
        </motion.section>
      )}

      {/* Ask AI */}
      <section id="ask" className="scroll-mt-36">
        <Reveal>
          <Chatbot />
        </Reveal>
      </section>

      {/* Skills */}
      <section>
        <Reveal>
          <SectionTitle icon={<FileText className="w-4 h-4" />} label="SKILLS" title="What I work with" />
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profile.skills.map((g, i) => (
            <Reveal key={g.group} delay={0.04 * i}>
              <div className="h-full p-5 rounded-2xl bg-elevated border border-slate-800 hover:border-cyan-500/40 transition-colors">
                <h3 className="text-sm font-semibold text-white mb-3">{g.group}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-mono bg-obsidian text-cyan-200 border border-slate-800 hover:border-cyan-400/50 hover:-translate-y-0.5 transition-all">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Timeline */}
      <section>
        <Reveal>
          <SectionTitle icon={<Briefcase className="w-4 h-4" />} label="EXPERIENCE & EDUCATION" title="Timeline" />
        </Reveal>
        <ol className="relative border-l border-slate-800 ml-3 space-y-8">
          {profile.experience.map((x, i) => {
            const edu = /msc|bachelor/i.test(x.role);
            return (
              <Reveal key={i} delay={0.05 * i}>
                <li className="ml-6">
                  <span className={`absolute -left-[11px] mt-1 w-5 h-5 rounded-full flex items-center justify-center border ${edu ? "bg-emerald-950 border-emerald-500/60 text-emerald-300" : "bg-cyan-950 border-cyan-500/60 text-cyan-300"}`}>
                    {edu ? <GraduationCap className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
                  </span>
                  <div className="p-5 rounded-2xl bg-elevated border border-slate-800 hover:border-cyan-500/30 transition-colors">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-bold text-white">
                        {x.role} <span className="text-slate-400 font-medium">· {x.company}</span>
                      </h3>
                      <span className="text-xs font-mono text-slate-500">{x.period}</span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-300 list-disc pl-5 marker:text-cyan-500">
                      {x.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              </Reveal>
            );
          })}
        </ol>
      </section>

      {/* Certifications */}
      <section>
        <Reveal>
          <SectionTitle icon={<Award className="w-4 h-4" />} label="CERTIFICATIONS" title="Learning" />
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {profile.certifications.map((c, i) => (
            <Reveal key={c.name} delay={0.04 * i}>
              <div className="p-4 rounded-2xl bg-elevated border border-slate-800 flex items-start gap-3">
                <Award className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-white">{c.name}</div>
                  <div className="text-xs text-slate-400">{c.issuer}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-36">
        <Reveal>
          <ContactForm />
        </Reveal>
      </section>
    </div>
  );
}

function SectionTitle({ icon, label, title }: { icon: React.ReactNode; label: string; title: string }) {
  return (
    <div className="mb-5">
      <div className="text-xs font-mono text-cyan-400 mb-1 inline-flex items-center gap-1.5">{icon} {label}</div>
      <h2 className="text-2xl font-extrabold text-white">{title}</h2>
    </div>
  );
}
