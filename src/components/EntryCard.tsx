import Link from "next/link";
import { ArrowRight, Layers, FileCode2, GitFork, Play, Github, ExternalLink } from "lucide-react";
import { entryUrl, type EntryMeta } from "@/lib/types";

const GRADIENTS = [
  "from-cyan-950 via-slate-900 to-emerald-950",
  "from-slate-900 via-cyan-950 to-sky-950",
  "from-emerald-950 via-slate-900 to-teal-950",
  "from-indigo-950 via-slate-900 to-cyan-950",
];

function hashIndex(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % GRADIENTS.length;
}

export default function EntryCard({ item }: { item: EntryMeta }) {
  const isProject = item.type === "project";
  const grad = GRADIENTS[hashIndex(item.slug)];
  const href = entryUrl(item);

  return (
    <article className="group relative bg-elevated/95 hover:bg-elevated border border-slate-800 hover:border-cyan-500/45 rounded-2xl overflow-hidden flex flex-col shadow-xl transition-all duration-300">
      <Link href={href} className="absolute inset-0 z-0" aria-label={item.title} />
      <div className="h-36 w-full relative overflow-hidden border-b border-slate-800">
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${grad} p-5 flex items-center justify-between relative overflow-hidden`}>
            <div className="absolute inset-0 opacity-25 hero-grid" />
            <div className="relative z-10 space-y-1">
              <div className="text-[11px] font-mono text-cyan-300/80 uppercase tracking-widest">
                {isProject ? "// SYSTEM ARCHITECTURE" : "// ENGINEERING DEEP-DIVE"}
              </div>
              <div className="text-xs font-mono text-slate-400">{isProject ? item.status || "Building" : item.category}</div>
            </div>
            <div className="relative z-10 w-11 h-11 rounded-2xl bg-obsidian/70 border border-white/10 flex items-center justify-center text-cyan-300">
              {isProject ? <Layers className="w-5 h-5" /> : <FileCode2 className="w-5 h-5" />}
            </div>
          </div>
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold uppercase backdrop-blur-md ${
              isProject
                ? "bg-cyan-950/85 text-cyan-300 border border-cyan-500/30"
                : "bg-emerald-950/85 text-emerald-300 border border-emerald-500/30"
            }`}
          >
            {isProject ? "Project" : "Blog"}
          </span>
          {!!item.diagrams && (
            <span className="px-2 py-1 rounded-lg text-[10px] font-mono bg-obsidian/85 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <GitFork className="w-3 h-3" />
              Diagram
            </span>
          )}
          {!!item.runnable && (
            <span className="px-2 py-1 rounded-lg text-[10px] font-mono bg-obsidian/85 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
              <Play className="w-3 h-3" />
              Runnable
            </span>
          )}
        </div>
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-obsidian/80 text-slate-300 border border-white/10 backdrop-blur-md">
          {item.date}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">{item.title}</h3>
        <p className="mt-2 text-sm text-slate-400 line-clamp-3 leading-relaxed">{item.summary}</p>
        <div className="mt-4 mb-5 flex flex-wrap gap-1.5">
          {item.tags.slice(0, 5).map((t) => (
            <span key={t} className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-obsidian text-slate-300 border border-slate-800">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-3.5 border-t border-slate-800/80 flex items-center justify-between">
          <div className="relative z-10 flex items-center gap-2">
            {item.github && (
              <a href={item.github} target="_blank" rel="noopener noreferrer" title="Source" className="p-1.5 rounded-lg bg-obsidian hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white">
                <Github className="w-3.5 h-3.5" />
              </a>
            )}
            {item.demo && (
              <a href={item.demo} target="_blank" rel="noopener noreferrer" title="Live demo" className="p-1.5 rounded-lg bg-obsidian hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-400">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <span className="text-[11px] font-mono text-slate-500">{item.readTime}</span>
          </div>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isProject ? "text-cyan-400" : "text-emerald-400"} group-hover:translate-x-0.5 transition-transform`}>
            {isProject ? "Open case study" : "Read article"} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
