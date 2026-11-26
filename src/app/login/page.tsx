import Link from "next/link";
import { Github, Lock } from "lucide-react";

const ERRORS: Record<string, string> = {
  not_owner: "That GitHub account isn't the site owner. The Studio is private.",
  state: "Your sign-in link expired. Try again.",
  oauth: "GitHub sign-in failed. Try again.",
  not_configured: "Studio login isn't set up yet. Add the GitHub OAuth variables in Vercel (see README).",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-20 hero-grid">
      <div className="w-full max-w-sm bg-elevated border border-slate-800 rounded-3xl p-8 text-center animate-reveal">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-white">Writer Studio</h1>
        <p className="mt-1 text-sm text-slate-400">Only the site owner can sign in.</p>
        {error && ERRORS[error] && (
          <p className="mt-4 text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-3 py-2">{ERRORS[error]}</p>
        )}
        <a href="/api/auth/login" className="mt-6 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-sm font-bold">
          <Github className="w-4 h-4" /> Sign in with GitHub
        </a>
        <Link href="/" className="mt-4 block text-xs font-mono text-slate-500 hover:text-cyan-300">← Back to site</Link>
      </div>
    </main>
  );
}
