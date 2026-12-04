"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, FolderGit2, User, Plus, Search, X, Layers } from "lucide-react";
import Intro from "../Intro";
import EntryCard from "../EntryCard";
import AboutPanel from "./AboutPanel";
import { useOwner } from "../useOwner";
import { BLOG_CATEGORIES, type EntryMeta } from "@/lib/types";
import type { TabId } from "../Header";

const TAB_META: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: "blog", label: "Blog", icon: BookOpen },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "about", label: "About me", icon: User },
];

export default function HomeTabs({ blogs, projects }: { blogs: EntryMeta[]; projects: EntryMeta[] }) {
  const params = useSearchParams();
  const router = useRouter();
  // Default to Blog; until the first post is published, open on Projects instead of an empty page.
  const urlTab = (params.get("tab") as TabId) || (blogs.length ? "blog" : "projects");
  const [tab, setTab] = useState<TabId>(urlTab);
  const [dir, setDir] = useState(1);
  const barRef = useRef<HTMLDivElement>(null);
  const owner = useOwner();

  const go = (next: TabId, opts: { scroll?: boolean } = {}) => {
    const from = TAB_META.findIndex((t) => t.id === tab);
    const to = TAB_META.findIndex((t) => t.id === next);
    setDir(to >= from ? 1 : -1);
    setTab(next);
    router.replace(`/?tab=${next}`, { scroll: false });
    if (opts.scroll !== false && barRef.current) {
      const top = barRef.current.getBoundingClientRect().top + window.scrollY - 72;
      if (window.scrollY > top || opts.scroll) window.scrollTo({ top, behavior: "smooth" });
    }
  };

  // Header links change the URL; follow them here.
  useEffect(() => {
    if (urlTab !== tab) go(urlTab, { scroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlTab]);

  // Deep links like /?tab=about#contact
  useEffect(() => {
    if (!window.location.hash) return;
    const t = setTimeout(() => document.querySelector(window.location.hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 500);
    return () => clearTimeout(t);
  }, [tab]);

  const askAboutMe = () => {
    go("about", { scroll: false });
    setTimeout(() => {
      document.getElementById("ask")?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => (document.getElementById("ask-input") as HTMLTextAreaElement | null)?.focus(), 600);
    }, 450);
  };

  const counts: Record<TabId, number | null> = { blog: blogs.length, projects: projects.length, about: null };

  return (
    <>
      <Intro onAsk={askAboutMe} />

      <div ref={barRef} className="sticky top-16 z-30 bg-obsidian/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-elevated border border-slate-800">
            {TAB_META.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => go(id)}
                className={`relative px-4 sm:px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${tab === id ? "text-slate-950" : "text-slate-400 hover:text-slate-200"}`}
              >
                {tab === id && (
                  <motion.span
                    layoutId="home-tab"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 shadow-lg shadow-cyan-500/20"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  <span className={id === "about" ? "hidden sm:inline" : ""}>{label}</span>
                  {id === "about" && <span className="sm:hidden">About</span>}
                  {counts[id] !== null && (
                    <span className={`text-[11px] font-mono px-1.5 rounded ${tab === id ? "bg-slate-950/20" : "bg-slate-800 text-slate-400"}`}>{counts[id]}</span>
                  )}
                </span>
              </button>
            ))}
          </div>
          {owner && tab !== "about" && (
            <a
              href={`/studio?new=${tab === "blog" ? "blog" : "project"}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 shadow-lg shadow-cyan-500/20 hover:-translate-y-0.5 transition-all"
            >
              <Plus className="w-4 h-4" /> Upload {tab === "blog" ? "blog" : "project"}
            </a>
          )}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 overflow-x-clip">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={tab}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 40 }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: d * -40 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {tab === "blog" && <BlogPanel items={blogs} owner={owner} />}
            {tab === "projects" && <ProjectsPanel items={projects} owner={owner} />}
            {tab === "about" && <AboutPanel owner={owner} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  );
}

function Empty({ title, text, cta }: { title: string; text: string; cta?: React.ReactNode }) {
  return (
    <div className="py-16 px-4 text-center bg-elevated/50 border border-dashed border-slate-800 rounded-3xl">
      <div className="w-14 h-14 rounded-2xl bg-elevated border border-slate-800 flex items-center justify-center mx-auto text-cyan-400 mb-4">
        <Layers className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md mx-auto mt-1">{text}</p>
      {cta && <div className="mt-6">{cta}</div>}
    </div>
  );
}

function BlogPanel({ items, owner }: { items: EntryMeta[]; owner: boolean }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useMemo(() => {
    const present = new Set(items.map((i) => i.category));
    return [...BLOG_CATEGORIES.filter((c) => present.has(c)), ...[...present].filter((c) => !(BLOG_CATEGORIES as readonly string[]).includes(c))];
  }, [items]);

  const shown = items.filter((i) => {
    if (category !== "all" && i.category !== category) return false;
    if (!query.trim()) return true;
    return [i.title, i.summary, i.category, ...i.tags].join(" ").toLowerCase().includes(query.toLowerCase());
  });

  if (!items.length)
    return (
      <Empty
        title="First articles are on the way"
        text="Posts on data analysis, data engineering, system design and AWS architecture are coming soon."
        cta={owner && <a href="/studio?new=blog" className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-sm font-bold">Write the first post</a>}
      />
    );

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {["all", ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                category === c ? "border-cyan-400/60 text-cyan-200" : "bg-elevated border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {category === c && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-cyan-500/15" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{c === "all" ? "All" : c}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts…"
            className="w-full pl-10 pr-14 py-2.5 rounded-xl bg-elevated border border-slate-800 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 text-sm text-white placeholder-slate-500 outline-none transition-all"
          />
          {query ? (
            <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white" aria-label="Clear">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">⌘K</span>
          )}
        </div>
      </div>
      {shown.length ? (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {shown.map((i, n) => (
              <EntryCard key={i.slug} item={i} index={n} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <Empty title="No posts match" text="Try another category or search term." />
      )}
    </div>
  );
}

function ProjectsPanel({ items, owner }: { items: EntryMeta[]; owner: boolean }) {
  if (!items.length)
    return <Empty title="Projects coming soon" text="Case studies are being written up." cta={owner && <a href="/studio?new=project" className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-sm font-bold">Add a project</a>} />;
  return (
    <div>
      <p className="text-sm text-slate-400 max-w-3xl mb-6">
        Each project combines data engineering, data analysis and an AI layer. Models and simulators compute the numbers; the LLM orchestrates, retrieves and explains. Every project has an eval set.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {items.map((i, n) => (
          <EntryCard key={i.slug} item={i} index={n} />
        ))}
      </div>
    </div>
  );
}
