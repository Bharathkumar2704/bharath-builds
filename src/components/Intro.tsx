"use client";
import { motion } from "motion/react";
import { Download, MapPin, Sparkles, MessageSquare } from "lucide-react";
import { profile } from "@/lib/profile";
import Social from "./Social";

const fade = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as const },
});

export default function Intro({ onAsk }: { onAsk: () => void }) {
  return (
    <section className="relative overflow-hidden border-b border-slate-800/70 hero-grid">
      <div className="pointer-events-none absolute -top-32 left-1/4 w-[28rem] h-[28rem] bg-cyan-500/10 rounded-full blur-3xl animate-drift" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 w-[28rem] h-[28rem] bg-emerald-500/10 rounded-full blur-3xl animate-drift-slow" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative">
        <div className="flex flex-col-reverse md:flex-row md:items-center gap-10">
          <div className="flex-1 min-w-0">
            {profile.openToWork.enabled && (
              <motion.div {...fade(0)} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/40 text-emerald-300 text-xs font-semibold mb-5">
                <span className="relative flex w-2 h-2">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400" />
                </span>
                {profile.openToWork.text}
              </motion.div>
            )}

            <motion.p {...fade(0.05)} className="font-mono text-sm text-cyan-300 mb-2">
              Hi, I&apos;m
            </motion.p>
            <motion.h1 {...fade(0.1)} className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
              {profile.name.split(" ")[0]}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">
                {profile.name.split(" ").slice(1).join(" ")}
              </span>
            </motion.h1>
            <motion.p {...fade(0.18)} className="mt-4 text-lg sm:text-xl text-slate-200 font-semibold max-w-2xl">
              {profile.headline}
            </motion.p>
            <motion.p {...fade(0.24)} className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed max-w-2xl">
              {profile.intro}
            </motion.p>
            <motion.div {...fade(0.28)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-mono text-slate-500">
              <MapPin className="w-3.5 h-3.5" /> {profile.location}
            </motion.div>

            <motion.div {...fade(0.34)} className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={profile.cv}
                download
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-sm font-bold shadow-lg shadow-cyan-500/20 hover:-translate-y-0.5 transition-all"
              >
                <Download className="w-4 h-4" /> Download CV
              </a>
              <button
                onClick={onAsk}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-700 hover:border-cyan-400/60 text-slate-100 text-sm font-semibold hover:-translate-y-0.5 transition-all"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" /> Ask AI about me
              </button>
              <a
                href="/?tab=about#contact"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-300 hover:text-white text-sm font-semibold"
              >
                <MessageSquare className="w-4 h-4 text-cyan-400" /> Contact
              </a>
              <Social />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto md:mx-0 shrink-0"
          >
            <div className="absolute -inset-3 rounded-full bg-gradient-to-br from-cyan-400/40 to-emerald-400/40 blur-2xl animate-pulse-slow" />
            <div className="relative w-40 h-40 sm:w-56 sm:h-56 rounded-full p-[3px] bg-gradient-to-br from-cyan-400 via-teal-300 to-emerald-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={profile.avatar} alt={profile.name} className="w-full h-full rounded-full object-cover border-4 border-obsidian" />
            </div>
          </motion.div>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {profile.stats.map((s, i) => (
            <motion.div
              key={s.label}
              {...fade(0.4 + i * 0.06)}
              className="bg-elevated/80 border border-slate-800 rounded-2xl px-4 py-3 hover:border-cyan-500/40 transition-colors"
            >
              <div className="text-2xl font-extrabold text-white">{s.value}</div>
              <div className="text-[11px] font-mono uppercase text-slate-400">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
