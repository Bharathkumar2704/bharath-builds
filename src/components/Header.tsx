"use client";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Link } from "next-view-transitions";
import { motion } from "motion/react";
import { PenTool } from "lucide-react";
import { profile } from "@/lib/profile";
import Social from "./Social";
import { useOwner } from "./useOwner";

export const TABS = [
  { id: "blog", label: "Blog" },
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

function Nav() {
  const path = usePathname() || "/";
  // On the home page the big tab bar under the intro does this job.
  if (path === "/") return <div className="hidden" />;
  const params = useSearchParams();
  const active: TabId | null =
    path === "/" ? ((params.get("tab") as TabId) || "blog") : path.startsWith("/blog/") ? "blog" : path.startsWith("/projects/") ? "projects" : null;

  return (
    <nav className="relative flex items-center p-1 rounded-xl bg-elevated/80 border border-slate-800">
      {TABS.map((t) => (
        <Link
          key={t.id}
          href={`/?tab=${t.id}`}
          scroll={false}
          className={`relative px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
            active === t.id ? "text-white" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {active === t.id && (
            <motion.span
              layoutId="header-tab"
              className="absolute inset-0 rounded-lg bg-slate-800 shadow"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative z-10">{t.label}</span>
          {active === t.id && (
            <motion.span
              layoutId="header-tab-line"
              className="absolute left-3 right-3 -bottom-[5px] h-[2px] rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
        </Link>
      ))}
    </nav>
  );
}

export default function Header() {
  const owner = useOwner();
  return (
    <header className="sticky top-0 z-40 glass-header border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 group min-w-0">
          <span className="relative w-9 h-9 rounded-full p-[2px] bg-gradient-to-br from-cyan-400 to-emerald-400 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.avatar} alt="" className="w-full h-full rounded-full object-cover" />
          </span>
          <span className="hidden sm:block min-w-0">
            <span className="block font-bold text-white tracking-tight text-sm truncate group-hover:text-cyan-300 transition-colors">{profile.name}</span>
            <span className="block text-[11px] font-mono text-slate-400 truncate">{profile.title}</span>
          </span>
        </Link>

        <Suspense fallback={<div className="h-9 w-56" />}>
          <Nav />
        </Suspense>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:block">
            <Social size="sm" />
          </div>
          {owner && (
            <Link
              href="/studio"
              title="Writer Studio"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Studio</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
