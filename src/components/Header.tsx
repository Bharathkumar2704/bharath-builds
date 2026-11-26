"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Github, LayoutGrid, BookOpen, FolderGit2, User, PenTool } from "lucide-react";
import { site } from "@/lib/site";

const NAV = [
  { href: "/", label: "Home", icon: LayoutGrid },
  { href: "/blog", label: "Blog", icon: BookOpen },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/about", label: "About", icon: User },
];

export default function Header() {
  const path = usePathname() || "/";
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-40 glass-header border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 group min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 p-[1px] shrink-0 shadow-lg shadow-cyan-500/10">
            <div className="w-full h-full bg-obsidian rounded-[11px] flex items-center justify-center font-mono font-bold text-sm text-cyan-300">
              {site.initials}
            </div>
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white tracking-tight text-sm sm:text-base truncate group-hover:text-cyan-400 transition-colors">
              {site.name}
            </div>
            <div className="hidden sm:block text-[11px] font-mono text-slate-400 truncate">{site.role}</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center p-1 rounded-xl bg-elevated border border-slate-800">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                isActive(href) ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-cyan-400" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub"
            className="p-2 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-800 text-slate-300"
          >
            <Github className="w-4 h-4" />
          </a>
          <Link
            href="/studio"
            title="Writer Studio (owner only)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 transition-all"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Studio</span>
          </Link>
        </div>
      </div>

      <div className="md:hidden border-t border-slate-800/80 px-4 py-2 bg-obsidian flex items-center gap-1 overflow-x-auto no-scrollbar">
        {NAV.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold text-center ${
              isActive(href) ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>
    </header>
  );
}
