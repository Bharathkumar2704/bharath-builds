import Link from "next/link";
import { ArrowLeft, Github, ExternalLink, Sparkles, Calendar, Clock } from "lucide-react";
import ArticleBody from "./ArticleBody";
import { renderMarkdown, extractHeadings } from "@/lib/markdown";
import { getRelated } from "@/lib/content";
import { entryUrl, type Entry } from "@/lib/types";
import { site } from "@/lib/site";

export default function EntryPage({ entry }: { entry: Entry }) {
  const isProject = entry.type === "project";
  const html = renderMarkdown(entry.content);
  const toc = extractHeadings(entry.content).filter((h) => h.depth === 2);
  const related = getRelated(entry, 3);

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={isProject ? "/projects" : "/blog"} className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-cyan-300 mb-6">
        <ArrowLeft className="w-3.5 h-3.5" /> {isProject ? "All projects" : "All articles"}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] gap-10">
        <article className="min-w-0">
          {entry.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={entry.cover} alt="" className="w-full h-48 sm:h-64 object-cover rounded-3xl border border-slate-800 mb-8" />
          ) : (
            <div className="w-full h-36 sm:h-44 rounded-3xl border border-slate-800 mb-8 bg-gradient-to-r from-cyan-950 via-slate-900 to-emerald-950 relative flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 opacity-25 hero-grid" />
              <div className="relative z-10 px-4 py-1.5 rounded-full bg-obsidian/75 border border-white/10 text-xs font-mono text-cyan-300">
                {site.name} • {isProject ? "System architecture case study" : entry.category}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold uppercase border ${
                isProject ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              }`}
            >
              {isProject ? `Project • ${entry.status || "Building"}` : entry.category}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400">
              <Calendar className="w-3.5 h-3.5" /> {entry.date}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400">
              <Clock className="w-3.5 h-3.5" /> {entry.readTime}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">{entry.title}</h1>
          {entry.summary && (
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed border-l-2 border-cyan-500 pl-4">{entry.summary}</p>
          )}

          <div className="mt-6 pb-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {entry.tags.map((t) => (
                <span key={t} className="px-2.5 py-1 rounded-lg text-xs font-mono bg-obsidian text-cyan-300 border border-slate-800">
                  #{t}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3">
              {entry.github && (
                <a href={entry.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white">
                  <Github className="w-3.5 h-3.5" /> Source
                </a>
              )}
              {entry.demo && (
                <a href={entry.demo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs font-semibold text-cyan-300">
                  <ExternalLink className="w-3.5 h-3.5" /> Live demo
                </a>
              )}
            </div>
          </div>

          <ArticleBody html={html} className="mt-7" />

          {related.length > 0 && (
            <div className="mt-14 pt-8 border-t border-slate-800">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4" /> Related builds &amp; articles
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((r) => (
                  <Link key={`${r.type}-${r.slug}`} href={entryUrl(r)} className="p-4 rounded-2xl bg-obsidian hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all">
                    <div className={`text-[11px] font-mono uppercase mb-1.5 ${r.type === "project" ? "text-cyan-400" : "text-emerald-400"}`}>{r.type}</div>
                    <div className="text-sm font-bold text-white line-clamp-2">{r.title}</div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{r.summary}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </article>

        {toc.length > 1 && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-3">On this page</div>
              <nav className="space-y-2 border-l border-slate-800">
                {toc.map((h) => (
                  <a key={h.id} href={`#${h.id}`} className="block pl-3 -ml-px border-l border-transparent hover:border-cyan-400 text-xs text-slate-400 hover:text-cyan-300 leading-snug">
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
