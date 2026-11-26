"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, Layers } from "lucide-react";
import EntryCard from "./EntryCard";
import { BLOG_CATEGORIES, type EntryMeta, type EntryType } from "@/lib/types";

type TypeFilter = "all" | EntryType;

export default function Feed({
  items,
  initialType = "all",
  showTypeTabs = true,
}: {
  items: EntryMeta[];
  initialType?: TypeFilter;
  showTypeTabs?: boolean;
}) {
  const [type, setType] = useState<TypeFilter>(initialType);
  const [category, setCategory] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const byType = items.filter((i) => type === "all" || i.type === type);
  const categories = useMemo(() => {
    const present = new Set(byType.map((i) => i.category));
    const ordered = [...BLOG_CATEGORIES.filter((c) => present.has(c)), ...[...present].filter((c) => !(BLOG_CATEGORIES as readonly string[]).includes(c))];
    return ordered;
  }, [byType]);
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    byType.forEach((i) => i.tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 20);
  }, [byType]);

  const shown = byType.filter((i) => {
    if (category !== "all" && i.category !== category) return false;
    if (tag !== "all" && !i.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
    if (query.trim()) {
      const blob = [i.title, i.summary, i.category, ...i.tags].join(" ").toLowerCase();
      if (!blob.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  const count = (t: TypeFilter) => items.filter((i) => t === "all" || i.type === t).length;
  const reset = () => {
    setCategory("all");
    setTag("all");
    setQuery("");
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        {showTypeTabs ? (
          <div className="inline-flex p-1 rounded-xl bg-elevated border border-slate-800 self-start">
            {(["all", "project", "blog"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setType(t);
                  reset();
                }}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm transition-all ${
                  type === t ? "font-semibold bg-slate-800 text-white shadow" : "font-medium text-slate-400 hover:text-slate-200"
                }`}
              >
                {t === "all" ? "All" : t === "project" ? "Projects" : "Blogs"}
                <span className={`ml-1.5 text-xs font-mono px-1.5 py-0.5 rounded ${type === t ? "bg-cyan-500/20 text-cyan-300" : "bg-slate-800 text-slate-400"}`}>
                  {count(t)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.length > 1 &&
              ["all", ...categories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    category === c ? "bg-cyan-500/15 border-cyan-500/50 text-cyan-300" : "bg-elevated border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {c === "all" ? "All categories" : c}
                </button>
              ))}
          </div>
        )}

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PySpark, Glue, system design…"
            className="w-full pl-10 pr-14 py-2.5 rounded-xl bg-elevated border border-slate-800 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 text-sm text-white placeholder-slate-500 outline-none transition-all"
          />
          {query ? (
            <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white" aria-label="Clear search">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 pointer-events-none">⌘K</span>
          )}
        </div>
      </div>

      {tagCounts.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
          <button
            onClick={() => setTag("all")}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              tag === "all" ? "bg-cyan-500/15 border-cyan-500/50 text-cyan-300" : "bg-elevated border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            All tech
          </button>
          {tagCounts.map(([t, n]) => (
            <button
              key={t}
              onClick={() => setTag(tag === t ? "all" : t)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-mono border transition-all ${
                tag === t ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300" : "bg-elevated border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              #{t} <span className="opacity-60">({n})</span>
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {shown.map((i) => (
            <EntryCard key={`${i.type}-${i.slug}`} item={i} />
          ))}
        </div>
      ) : (
        <div className="py-16 px-4 text-center bg-elevated/50 border border-dashed border-slate-800 rounded-3xl">
          <div className="w-14 h-14 rounded-2xl bg-elevated border border-slate-800 flex items-center justify-center mx-auto text-cyan-400 mb-4">
            <Layers className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white">{items.length ? "Nothing matches that filter" : "First posts coming soon"}</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto mt-1">
            {items.length ? "Clear the search or pick another tag." : "Articles on data analysis, data engineering, system design and AWS are on the way."}
          </p>
          {items.length > 0 && (
            <button onClick={reset} className="mt-6 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200">
              Reset filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
