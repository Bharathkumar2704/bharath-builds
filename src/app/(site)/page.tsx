import Link from "next/link";
import { Cpu, BookOpen, GitFork, Play, FolderGit2, FilePenLine, Github } from "lucide-react";
import Feed from "@/components/Feed";
import { getEntries, toMeta } from "@/lib/content";
import { site } from "@/lib/site";

export default function HomePage() {
  const entries = getEntries();
  const projects = entries.filter((e) => e.type === "project").length;
  const blogs = entries.filter((e) => e.type === "blog").length;
  const diagrams = entries.reduce((n, e) => n + (e.diagrams || 0), 0);
  const runnable = entries.reduce((n, e) => n + (e.runnable || 0), 0);

  const stats = [
    { label: "Projects", value: projects, note: "Builds and case studies", icon: Cpu, color: "text-white", iconColor: "text-cyan-400" },
    { label: "Articles", value: blogs, note: "Deep-dive posts", icon: BookOpen, color: "text-white", iconColor: "text-emerald-400" },
    { label: "Diagrams", value: diagrams, note: "Architecture blueprints", icon: GitFork, color: "text-cyan-300", iconColor: "text-cyan-400" },
    { label: "Runnable", value: runnable, note: "Python examples", icon: Play, color: "text-emerald-300", iconColor: "text-emerald-400" },
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-800/70 hero-grid">
        <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 relative">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated border border-cyan-500/30 text-cyan-300 text-xs font-mono mb-4">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{site.tagline}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
                Engineering{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">data platforms</span> &amp;{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">AI systems</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">{site.description}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/projects" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 text-slate-100 border border-slate-700/80 hover:border-cyan-500/50 text-xs sm:text-sm font-medium transition-all">
                  <FolderGit2 className="w-4 h-4 text-cyan-400" /> See projects
                </Link>
                <Link href="/blog" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 text-slate-100 border border-slate-700/80 hover:border-emerald-500/50 text-xs sm:text-sm font-medium transition-all">
                  <FilePenLine className="w-4 h-4 text-emerald-400" /> Read the blog
                </Link>
                <a href={site.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/15 to-emerald-500/15 hover:from-cyan-500/25 hover:to-emerald-500/25 text-cyan-200 border border-cyan-500/30 text-xs sm:text-sm font-semibold transition-all">
                  <Github className="w-4 h-4 text-emerald-400" /> GitHub
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:w-80 shrink-0">
              {stats.map(({ label, value, note, icon: Icon, color, iconColor }) => (
                <div key={label} className="bg-elevated/90 border border-slate-800 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[11px] font-mono uppercase">{label}</span>
                    <Icon className={`w-4 h-4 ${iconColor}`} />
                  </div>
                  <div className={`text-2xl font-extrabold mt-1 ${color}`}>{value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Feed items={entries.map(toMeta)} />
      </main>
    </>
  );
}
