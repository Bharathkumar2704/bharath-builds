"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, Loader2, CheckCircle2, Mail } from "lucide-react";
import { profile } from "@/lib/profile";
import Social from "../Social";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverError, setServerError] = useState("");

  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Enter a valid email";
    if (form.message.trim().length < 10) errs.message = "Write a short message (10+ characters)";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setState("sending");
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Couldn't send. Try email instead.");
      setState("sent");
    } catch (err) {
      setServerError((err as Error).message);
      setState("error");
    }
  };

  const field = "w-full px-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 text-sm text-white placeholder-slate-500 outline-none";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-8 p-6 sm:p-8 rounded-3xl border border-slate-800 bg-gradient-to-br from-elevated via-elevated to-cyan-950/30">
      <div>
        <div className="text-xs font-mono text-cyan-400 mb-1">// CONTACT</div>
        <h2 className="text-2xl font-extrabold text-white">Let&apos;s talk</h2>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Hiring for a data or AI engineering role, or want to discuss a project? Send a message and I&apos;ll reply by email.
        </p>
        <a href={`mailto:${profile.links.email}`} className="mt-5 inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200">
          <Mail className="w-4 h-4" /> {profile.links.email}
        </a>
        <div className="mt-5">
          <Social />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {state === "sent" ? (
          <motion.div key="sent" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center text-center p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            <h3 className="mt-3 text-lg font-bold text-white">Message sent</h3>
            <p className="text-sm text-slate-300">Thanks, {form.name.split(" ")[0]}. I&apos;ll get back to you soon.</p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} className="space-y-3" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <input className={field} placeholder="Your name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
                {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
              </div>
              <div>
                <input className={field} type="email" placeholder="you@company.com" value={form.email} onChange={(e) => set("email", e.target.value)} maxLength={200} />
                {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
              </div>
            </div>
            {/* Honeypot: hidden from people, filled by bots */}
            <input className="hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} aria-hidden="true" />
            <div>
              <textarea className={`${field} resize-none`} rows={5} placeholder="Tell me about the role or project…" value={form.message} onChange={(e) => set("message", e.target.value)} maxLength={5000} />
              {errors.message && <p className="mt-1 text-xs text-rose-300">{errors.message}</p>}
            </div>
            {state === "error" && <p className="text-xs text-rose-300">{serverError}</p>}
            <button type="submit" disabled={state === "sending"} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-sm font-bold disabled:opacity-60 hover:-translate-y-0.5 transition-all">
              {state === "sending" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send message
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
