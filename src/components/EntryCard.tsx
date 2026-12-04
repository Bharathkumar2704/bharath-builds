"use client";
import { Link } from "next-view-transitions";
import { motion } from "motion/react";
import { ArrowRight, GitFork, Play, Github, ExternalLink } from "lucide-react";
import { entryUrl, coverName, type EntryMeta } from "@/lib/types";
import AutoCover from "./AutoCover";


export default function EntryCard({ item, index = 0 }: { item: EntryMeta; index?: number }) {
  const isProject = item.type === "project";
  const href = entryUrl(item);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6 }}
      className="group relative bg-elevated border border-slate-800 hover:border-cyan-400/50 rounded-2xl overflow-hidden flex flex-col shadow-xl hover:shadow-cyan-500/10 transition-[border-color,box-shadow] duration-300"
    >
      <Link href={href} className="absolute inset-0 z-0" aria-label={item.title} />
      <div className="aspect-[16/9] w-full relative overflow-hidden border-b border-slate-800" style={{ viewTransitionName: coverName(item) }}>
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        ) : (
          <AutoCover title={item.title} label={isProject ? item.status || "Project" : item.category} seed={item.slug} tags={item.tags} />
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {!!item.diagrams && (
            <span className="px-2 py-1 rounded-lg text-[10px] font-mono bg-obsidian/85 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 backdrop-blur">
              <GitFork className="w-3 h-3" /> Diagram
            </span>
          )}
          {!!item.runnable && (
            <span className="px-2 py-1 rounded-lg text-[10px] font-mono bg-obsidian/85 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 backdrop-blur">
              <Play className="w-3 h-3" /> Runnable
            </span>
          )}
          {!item.published && (
            <span className="px-2 py-1 rounded-lg text-[10px] font-mono bg-amber-950/90 text-amber-300 border border-amber-500/40">Draft</span>
          )}
        </div>
        {isProject && item.status && item.cover && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-obsidian/80 text-cyan-300 border border-white/10 backdrop-blur">
            {item.status}
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 mb-2">
          <span className={isProject ? "text-cyan-400" : "text-emerald-400"}>{isProject ? "PROJECT" : item.category.toUpperCase()}</span>
          <span>·</span>
          <span>{isProject ? item.date.slice(0, 7) : `${item.date} · ${item.readTime}`}</span>
        </div>
        <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">{item.title}</h3>
        <p className="mt-2 text-sm text-slate-400 line-clamp-3 leading-relaxed">{item.summary}</p>
        <div className="mt-4 mb-5 flex flex-wrap gap-1.5">
          {item.tags.slice(0, isProject ? 6 : 4).map((t) => (
            <span key={t} className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-obsidian text-slate-300 border border-slate-800">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-3.5 border-t border-slate-800/80 flex items-center justify-between">
          <div className="relative z-10 flex items-center gap-2">
            {item.github && (
              <a href={item.github} target="_blank" rel="noopener noreferrer" title="Source code" className="p-1.5 rounded-lg bg-obsidian hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white">
                <Github className="w-3.5 h-3.5" />
              </a>
            )}
            {item.demo && (
              <a href={item.demo} target="_blank" rel="noopener noreferrer" title="Live demo" className="p-1.5 rounded-lg bg-obsidian hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-400">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isProject ? "text-cyan-400" : "text-emerald-400"}`}>
            {isProject ? "View project" : "Read article"}
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </motion.article>
  );
}
