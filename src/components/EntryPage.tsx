import { Link } from "next-view-transitions";
import { ArrowLeft, Github, ExternalLink, Sparkles, Calendar, Clock, PlayCircle, Images } from "lucide-react";
import ArticleBody from "./ArticleBody";
import AutoCover from "./AutoCover";
import ReadingProgress from "./ReadingProgress";
import OwnerEdit from "./OwnerEdit";
import Comments from "./Comments";
import Reveal from "./Reveal";
import Social from "./Social";
import { renderMarkdown, extractHeadings } from "@/lib/markdown";
import { getRelated } from "@/lib/content";
import { entryUrl, coverName, type Entry } from "@/lib/types";
import { profile } from "@/lib/profile";

export default function EntryPage({ entry }: { entry: Entry }) {
  const isProject = entry.type === "project";
  const html = renderMarkdown(entry.content);
  const toc = extractHeadings(entry.content).filter((h) => h.depth === 2);
  const related = getRelated(entry, 3);

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ReadingProgress />
      <div className="flex items-center justify-between gap-3 mb-6">
        <Link href={isProject ? "/?tab=projects" : "/?tab=blog"} className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-cyan-300 group">
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> {isProject ? "All projects" : "All articles"}
        </Link>
        <OwnerEdit type={entry.type} slug={entry.slug} />
      </div>

      <div className={`${entry.cover ? "aspect-[21/9]" : "aspect-[3/1] sm:aspect-[4/1]"} w-full rounded-3xl border border-slate-800 mb-8 overflow-hidden`} style={{ viewTransitionName: coverName(entry) }}>
        {entry.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={entry.cover} alt="" className="w-full h-full object-cover" />
        ) : (
          <AutoCover title={entry.title} label={isProject ? entry.status || "Project" : entry.category} seed={entry.slug} tags={entry.tags} large />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] gap-10">
        <article className="min-w-0">
          <Reveal>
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

            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">{entry.title}</h1>
            {entry.summary && (
              <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed border-l-2 border-cyan-500 pl-4">{entry.summary}</p>
            )}
          </Reveal>

          <div className="mt-6 pb-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {entry.tags.map((t) => (
                <span key={t} className="px-2.5 py-1 rounded-lg text-xs font-mono bg-obsidian text-cyan-300 border border-slate-800">
                  {isProject ? t : `#${t}`}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {entry.github && (
                <a href={entry.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white hover:-translate-y-0.5 transition-all">
                  <Github className="w-3.5 h-3.5" /> Source code
                </a>
              )}
              {entry.demo && (
                <a href={entry.demo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-bold hover:-translate-y-0.5 transition-all">
                  <ExternalLink className="w-3.5 h-3.5" /> Live demo
                </a>
              )}
              {entry.video && (
                <a href={entry.video} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-elevated border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200">
                  <PlayCircle className="w-3.5 h-3.5 text-cyan-400" /> Demo video
                </a>
              )}
            </div>
          </div>

          <ArticleBody html={html} className="mt-7" />

          {!!entry.screenshots?.length && (
            <section className="mt-10">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-2 mb-4">
                <Images className="w-4 h-4" /> Screenshots
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {entry.screenshots.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block rounded-2xl overflow-hidden border border-slate-800 hover:border-cyan-400/50 transition-colors">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" loading="lazy" className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500" />
                  </a>
                ))}
              </div>
            </section>
          )}

          <div className="mt-12 p-5 rounded-2xl bg-elevated border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={profile.avatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400/50" />
              <div>
                <div className="text-sm font-bold text-white">{profile.name}</div>
                <div className="text-xs text-slate-400">{profile.title}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/?tab=about" className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 mr-2">More about me →</Link>
              <Social size="sm" />
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-12">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4" /> Related
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((r) => (
                  <Link key={`${r.type}-${r.slug}`} href={entryUrl(r)} className="p-4 rounded-2xl bg-obsidian hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 hover:-translate-y-1 transition-all">
                    <div className={`text-[11px] font-mono uppercase mb-1.5 ${r.type === "project" ? "text-cyan-400" : "text-emerald-400"}`}>{r.type}</div>
                    <div className="text-sm font-bold text-white line-clamp-2">{r.title}</div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{r.summary}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <Comments term={`${entry.type}/${entry.slug}`} />
        </article>

        {toc.length > 1 && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-3">On this page</div>
              <nav className="space-y-2 border-l border-slate-800">
                {toc.map((h) => (
                  <a key={h.id} href={`#${h.id}`} className="block pl-3 -ml-px border-l border-transparent hover:border-cyan-400 text-xs text-slate-400 hover:text-cyan-300 leading-snug transition-colors">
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
