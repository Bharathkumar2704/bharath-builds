"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  PenTool, Save, FileDown, Rocket, FolderOpen, FilePlus2, ImagePlus, Trash2, X, LogOut, Sparkles,
  Eye, Loader2, Square, Copy, CornerDownLeft, Replace, ExternalLink, Github, CheckCircle2, AlertCircle, Info,
  FileUp, BarChart3,
} from "lucide-react";
import ArticleBody from "@/components/ArticleBody";
import ThumbnailPicker from "./ThumbnailPicker";
import { importFile } from "@/lib/importDoc";
import { renderMarkdown } from "@/lib/markdown";
import { BLOG_CATEGORIES, PROJECT_STATUSES, entryUrl, type Entry, type EntryMeta, type EntryType } from "@/lib/types";
import { slugify, toMarkdownFile, today, readTime } from "@/lib/util";

type Status = { storage: "github" | "local" | "none"; repo: string | null; branch: string; ai: boolean; model: string; devBypass: boolean };
type Form = {
  type: EntryType; title: string; slug: string; category: string; status: string; tags: string; summary: string;
  date: string; cover: string; github: string; demo: string; video: string; screenshots: string[]; featured: boolean; content: string;
};

const PROJECT_TEMPLATE = `## The problem

What problem does this solve, and for whom?

## How it works

\`\`\`mermaid
flowchart LR
    A[Data source] --> B[Ingest] --> C[(Storage)] --> D[Model / logic] --> E[App]
\`\`\`

## Tech stack and architecture

- 

## Results

| Metric | Value |
| :--- | :--- |
| [TODO] | [TODO] |

## What I learned / next steps

- 
`;
type Toast = { id: number; msg: string; kind: "success" | "error" | "info"; link?: string };

const AUTOSAVE_KEY = "studio_autosave_v1";
const blank = (type: EntryType = "blog"): Form => ({
  type, title: "", slug: "", category: type === "blog" ? BLOG_CATEGORIES[1] : "AI Engineering", status: "Building",
  tags: "", summary: "", date: today(), cover: "", github: "", demo: "", video: "", screenshots: [], featured: false,
  content: type === "project" ? PROJECT_TEMPLATE : "",
});

const input = "w-full px-3.5 py-2 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 text-sm text-white outline-none placeholder-slate-600";
const label = "block text-[11px] font-mono uppercase text-slate-400 mb-1";
const chip = "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

export default function StudioApp() {
  const [status, setStatus] = useState<Status | null>(null);
  const [form, setForm] = useState<Form>(blank());
  const [slugTouched, setSlugTouched] = useState(false);
  const [original, setOriginal] = useState<{ type: EntryType; slug: string; published: boolean } | null>(null);
  const [entries, setEntries] = useState<EntryMeta[] | null>(null);
  const [showOpen, setShowOpen] = useState(false);
  const [tab, setTab] = useState<"preview" | "ai">("preview");
  const [busy, setBusy] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [restore, setRestore] = useState<{ form: Form; at: string } | null>(null);
  const [blobMap, setBlobMap] = useState<Record<string, string>>({});
  const [previewHtml, setPreviewHtml] = useState("");
  const [dirty, setDirty] = useState(false);

  // AI writer state
  const [aiOut, setAiOut] = useState("");
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [heading, setHeading] = useState("");
  const [diagramDesc, setDiagramDesc] = useState("");
  const [codeDesc, setCodeDesc] = useState("");
  const [codeLang, setCodeLang] = useState("python");
  const [instruction, setInstruction] = useState("");
  const [selection, setSelection] = useState({ start: 0, end: 0, text: "" });
  const [aiTitle, setAiTitle] = useState("");

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const openEntryRef = useRef<((m: EntryMeta, force?: boolean) => void) | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const shotsRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const toast = useCallback((msg: string, kind: Toast["kind"] = "success", link?: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind, link }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), link ? 7000 : 3800);
  }, []);

  const update = useCallback(<K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }, []);

  // ---------- load status, entries, autosave ----------
  const loadEntries = useCallback(async () => {
    try {
      const r = await fetch("/api/studio/entries", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setEntries(j.items);
    } catch (e) {
      setEntries([]);
      toast(`Couldn't load entries: ${(e as Error).message}`, "error");
    }
  }, [toast]);

  useEffect(() => {
    fetch("/api/studio/status").then((r) => r.json()).then(setStatus).catch(() => {});
    loadEntries();
    const q = new URLSearchParams(window.location.search);
    const edit = q.get("edit");
    const fresh = q.get("new");
    if (edit && /^(blog|project)\/[a-z0-9-]+$/.test(edit)) {
      const [type, slug] = edit.split("/");
      openEntryRef.current?.({ type, slug } as EntryMeta, true);
      return;
    }
    if (fresh === "blog" || fresh === "project") setForm(blank(fresh));
    try {
      const saved = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || "null");
      if (saved?.form?.content || saved?.form?.title) setRestore(saved);
    } catch {}
  }, [loadEntries]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ form, at: new Date().toLocaleString() }));
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [form, dirty]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // ---------- preview (debounced; uploaded images shown from memory until deployed) ----------
  useEffect(() => {
    const t = setTimeout(() => {
      let md = form.content || "*Start writing on the left. The preview updates as you type.*";
      for (const [url, blob] of Object.entries(blobMap)) md = md.split(`(${url})`).join(`(${blob})`);
      setPreviewHtml(renderMarkdown(md));
    }, 300);
    return () => clearTimeout(t);
  }, [form.content, blobMap]);

  const tagList = useMemo(() => form.tags.split(",").map((t) => t.trim()).filter(Boolean), [form.tags]);
  const filePath = `content/${form.type === "blog" ? "blogs" : "projects"}/${form.slug || slugify(form.title || "untitled")}.md`;

  const toEntry = (published: boolean): Entry => ({
    type: form.type, slug: form.slug || slugify(form.title), title: form.title, summary: form.summary, category: form.category,
    tags: tagList, date: form.date || today(), cover: form.cover || undefined, published, featured: form.featured,
    status: form.type === "project" ? form.status : undefined, github: form.github || undefined, demo: form.demo || undefined,
    video: form.type === "project" ? form.video || undefined : undefined, screenshots: form.type === "project" ? form.screenshots : undefined,
    content: form.content,
  });

  // ---------- editor helpers ----------
  const captureSelection = () => {
    const ta = editorRef.current;
    if (!ta) return;
    setSelection({ start: ta.selectionStart, end: ta.selectionEnd, text: ta.value.slice(ta.selectionStart, ta.selectionEnd) });
  };

  const insertText = (text: string, opts: { replace?: { start: number; end: number } } = {}) => {
    const ta = editorRef.current;
    const value = form.content;
    const start = opts.replace ? opts.replace.start : ta ? ta.selectionStart : value.length;
    const end = opts.replace ? opts.replace.end : ta ? ta.selectionEnd : value.length;
    const next = value.slice(0, start) + text + value.slice(end);
    update("content", next);
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + text.length;
    });
  };

  const wrap = (before: string, after = before, placeholder = "text") => {
    const ta = editorRef.current;
    if (!ta) return;
    const sel = form.content.slice(ta.selectionStart, ta.selectionEnd) || placeholder;
    insertText(`${before}${sel}${after}`);
  };

  const snippet = (kind: string) => {
    const ta = editorRef.current;
    const sel = ta ? form.content.slice(ta.selectionStart, ta.selectionEnd) : "";
    const S: Record<string, string> = {
      h2: `\n## ${sel || "Section heading"}\n`,
      h3: `\n### ${sel || "Sub-heading"}\n`,
      list: `\n- ${sel || "First point"}\n- Second point\n`,
      quote: `\n> ${sel || "Key insight"}\n`,
      link: `[${sel || "link text"}](https://)`,
      code: `\n\`\`\`sql\n${sel || "SELECT customer_id, SUM(amount) AS revenue\nFROM orders\nGROUP BY customer_id;"}\n\`\`\`\n`,
      pyrun: `\n\`\`\`python run\n${sel || 'import pandas as pd\n\ndf = pd.DataFrame({"region": ["South", "North", "South"], "sales": [120, 80, 95]})\nprint(df.groupby("region")["sales"].sum())'}\n\`\`\`\n`,
      mermaid: `\n\`\`\`mermaid\nflowchart LR\n    A[Sources] --> B[Ingest: Kinesis / DMS]\n    B --> C[(S3 raw)]\n    C --> D[Glue transform]\n    D --> E[(Athena / Redshift)]\n    E --> F[QuickSight]\n\`\`\`\n`,
      table: `\n| Metric | Before | After |\n| :--- | :--- | :--- |\n| Latency | [TODO] | [TODO] |\n| Cost / day | [TODO] | [TODO] |\n`,
      hr: `\n---\n`,
    };
    insertText(S[kind] || "");
  };

  const onEditorKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === "Tab") {
      e.preventDefault();
      insertText("  ");
    } else if (mod && e.key.toLowerCase() === "b") {
      e.preventDefault();
      wrap("**");
    } else if (mod && e.key.toLowerCase() === "i") {
      e.preventDefault();
      wrap("*");
    } else if (mod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save(false);
    }
  };

  // ---------- images ----------
  const uploadImage = async (file: File, asCover = false) => {
    if (!file.type.startsWith("image/")) return toast("That file isn't an image.", "error");
    setBusy("upload");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/studio/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setBlobMap((m) => ({ ...m, [j.url]: URL.createObjectURL(file) }));
      if (asCover) update("cover", j.url);
      else insertText(`\n![${file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ")}](${j.url})\n`);
      toast(status?.storage === "github" ? "Image uploaded. It goes live with your next published post." : "Image uploaded.");
    } catch (e) {
      toast(`Upload failed: ${(e as Error).message}`, "error");
    } finally {
      setBusy(null);
    }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
    if (file) {
      e.preventDefault();
      uploadImage(file);
    }
  };
  const onDrop = (e: React.DragEvent) => {
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
    if (file) {
      e.preventDefault();
      uploadImage(file);
    }
  };

  // ---------- save / open / delete ----------
  async function save(publish: boolean) {
    if (!form.title.trim()) return toast("Add a title first.", "error");
    if (!form.content.trim()) return toast("Write some content first.", "error");
    const entry = toEntry(publish);
    setBusy(publish ? "publish" : "draft");
    try {
      const r = await fetch("/api/studio/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entry, original }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setOriginal({ type: entry.type, slug: entry.slug, published: publish });
      setForm((f) => ({ ...f, slug: entry.slug }));
      setDirty(false);
      localStorage.removeItem(AUTOSAVE_KEY);
      const where = j.mode === "github" ? "GitHub" : "local files";
      toast(
        publish
          ? j.mode === "github"
            ? "Published. Vercel is rebuilding the site (about a minute)."
            : `Published to ${where}. Refresh the public page to see it.`
          : `Draft saved to ${where}. It isn't public.`,
        "success",
        j.commitUrl
      );
      loadEntries();
    } catch (e) {
      toast(`Save failed: ${(e as Error).message}`, "error");
    } finally {
      setBusy(null);
    }
  }

  const openEntry = async (m: EntryMeta, force = false) => {
    if (!force && dirty && !confirm("You have unsaved changes. Open another entry anyway?")) return;
    setBusy("open");
    try {
      const r = await fetch(`/api/studio/entries/${m.type}/${m.slug}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const e: Entry = j.entry;
      setForm({
        type: e.type, title: e.title, slug: e.slug, category: e.category, status: e.status || "Building", tags: e.tags.join(", "),
        summary: e.summary, date: e.date, cover: e.cover || "", github: e.github || "", demo: e.demo || "", featured: !!e.featured,
        video: e.video || "", screenshots: e.screenshots || [],
        content: e.content.replace(/^\n+/, ""),
      });
      setSlugTouched(true);
      setOriginal({ type: e.type, slug: e.slug, published: e.published });
      setDirty(false);
      setShowOpen(false);
      setRestore(null);
    } catch (e) {
      toast(`Couldn't open: ${(e as Error).message}`, "error");
    } finally {
      setBusy(null);
    }
  };

  openEntryRef.current = openEntry;

  // ---------- import .md / .docx ----------
  const uploadRaw = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/studio/upload", { method: "POST", body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    setBlobMap((m) => ({ ...m, [j.url]: URL.createObjectURL(file) }));
    return j.url as string;
  };

  const importDoc = async (file: File) => {
    if (form.content.trim() && form.content !== PROJECT_TEMPLATE && !confirm("Replace the current content with the imported file?")) return;
    setBusy("import");
    try {
      const { content, meta } = await importFile(file, uploadRaw);
      setForm((f) => ({
        ...f,
        content: content.trim() + "\n",
        title: typeof meta.title === "string" && !f.title ? meta.title : f.title,
        slug:
          typeof meta.slug === "string" && /^[a-z0-9-]+$/.test(meta.slug) && !slugTouched
            ? meta.slug
            : typeof meta.title === "string" && !f.title && !slugTouched
              ? slugify(meta.title)
              : f.slug,
        summary: typeof meta.summary === "string" && !f.summary ? meta.summary : f.summary,
        tags: Array.isArray(meta.tags) && !f.tags ? meta.tags.join(", ") : f.tags,
        category: typeof meta.category === "string" ? meta.category : f.category,
        cover: typeof meta.cover === "string" && !f.cover ? meta.cover : f.cover,
      }));
      setDirty(true);
      toast(`Imported ${file.name}. Check the preview, then publish.`);
    } catch (e) {
      toast(`Import failed: ${(e as Error).message}`, "error");
    } finally {
      setBusy(null);
    }
  };

  const addScreenshots = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("shots");
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 8)) urls.push(await uploadRaw(f));
      setForm((f) => ({ ...f, screenshots: [...f.screenshots, ...urls].slice(0, 12) }));
      setDirty(true);
      toast(`${urls.length} screenshot${urls.length === 1 ? "" : "s"} added.`);
    } catch (e) {
      toast(`Upload failed: ${(e as Error).message}`, "error");
    } finally {
      setBusy(null);
    }
  };

  const removeEntry = async (m: EntryMeta) => {
    if (!confirm(`Delete "${m.title}"? This removes the file from the repo.`)) return;
    try {
      const r = await fetch(`/api/studio/entries/${m.type}/${m.slug}`, { method: "DELETE" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      toast("Deleted.", "info");
      if (original?.slug === m.slug && original.type === m.type) newBlank();
      loadEntries();
    } catch (e) {
      toast(`Delete failed: ${(e as Error).message}`, "error");
    }
  };

  const newBlank = (type: EntryType = form.type) => {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    setForm(blank(type));
    setSlugTouched(false);
    setOriginal(null);
    setDirty(false);
    setAiOut("");
    localStorage.removeItem(AUTOSAVE_KEY);
  };

  const download = () => {
    if (!form.title.trim()) return toast("Add a title first.", "error");
    const e = toEntry(original?.published ?? false);
    const blob = new Blob([toMarkdownFile(e)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${e.slug}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // ---------- AI writer ----------
  const runAi = async (action: string, extra: Record<string, unknown> = {}) => {
    if (!status?.ai) return toast("Add a free GEMINI_API_KEY or GROQ_API_KEY to enable Help me write.", "error");
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setAiBusy(action);
    if (action !== "meta") setAiOut("");
    setTab("ai");
    const payload = {
      action, title: form.title, type: form.type, category: form.category, content: form.content,
      topic: topic || form.title, notes, ...extra,
    };
    try {
      const r = await fetch("/api/studio/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${r.status}`);
      }
      if (action === "meta") {
        const j = await r.json();
        if (j.summary) update("summary", j.summary);
        if (Array.isArray(j.tags)) update("tags", j.tags.join(", "));
        if (j.title) setAiTitle(j.title);
        toast("Summary and tags filled in.");
        return;
      }
      const reader = r.body!.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAiOut((s) => s + dec.decode(value, { stream: true }));
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast(`AI: ${(e as Error).message}`, "error");
    } finally {
      setAiBusy(null);
      abortRef.current = null;
    }
  };

  const stopAi = () => abortRef.current?.abort();
  const hasSel = selection.text.trim().length > 0;

  // ---------- render ----------
  const storageBadge =
    status?.storage === "github" ? (
      <span className="inline-flex items-center gap-1.5 font-mono"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />{status.repo}@{status.branch}</span>
    ) : status?.storage === "local" ? (
      <span className="inline-flex items-center gap-1.5 font-mono"><span className="w-2 h-2 rounded-full bg-amber-400" />Local files (dev)</span>
    ) : status ? (
      <span className="inline-flex items-center gap-1.5 font-mono text-rose-300"><span className="w-2 h-2 rounded-full bg-rose-400" />Storage not configured</span>
    ) : null;

  return (
    <div className="flex-1 flex flex-col max-w-[1500px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top toolbar */}
      <div className="bg-elevated border border-slate-800 rounded-2xl p-4 mb-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <PenTool className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-white">Writer Studio</h1>
              {original && (
                <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${original.published ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-amber-500/15 text-amber-300 border-amber-500/30"}`}>
                  {original.published ? "Editing published" : "Editing draft"}
                </span>
              )}
              {dirty && <span className="text-[11px] font-mono text-slate-500">• unsaved</span>}
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">Markdown + Mermaid + runnable Python • {storageBadge}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => newBlank()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-300">
            <FilePlus2 className="w-3.5 h-3.5" /> New
          </button>
          <Link href="/studio/insights" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-300">
            <BarChart3 className="w-3.5 h-3.5" /> Insights
          </Link>
          <button onClick={() => { setShowOpen(true); loadEntries(); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-300">
            <FolderOpen className="w-3.5 h-3.5" /> Open
          </button>
          <button onClick={download} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300">
            <FileDown className="w-3.5 h-3.5" /> .md
          </button>
          <button onClick={() => save(false)} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-60">
            {busy === "draft" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-amber-400" />} Save draft
          </button>
          <button onClick={() => save(true)} disabled={!!busy} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/20 disabled:opacity-60">
            {busy === "publish" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
            {original?.published ? "Update live post" : "Publish"}
          </button>
          {original?.published && (
            <Link href={entryUrl(original)} target="_blank" className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="View live page">
              <ExternalLink className="w-4 h-4" />
            </Link>
          )}
          {!status?.devBypass && (
            <form action="/api/auth/logout" method="post">
              <button className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800" title="Sign out">
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      {restore && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-amber-950/30 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
          <span>Unsaved draft from {restore.at}: &ldquo;{restore.form.title || "Untitled"}&rdquo;</span>
          <div className="flex gap-2">
            <button onClick={() => { setForm(restore.form); setSlugTouched(!!restore.form.slug); setDirty(true); setRestore(null); }} className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold">Restore</button>
            <button onClick={() => { localStorage.removeItem(AUTOSAVE_KEY); setRestore(null); }} className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300">Discard</button>
          </div>
        </div>
      )}

      {status?.storage === "none" && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200">
          Publishing isn&apos;t set up. Add <code>GITHUB_TOKEN</code> and <code>GITHUB_REPO</code> in Vercel → Settings → Environment Variables, then redeploy.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-[72vh]">
        {/* LEFT: form + editor */}
        <div className="bg-elevated border border-slate-800 rounded-2xl p-5 flex flex-col gap-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-obsidian border border-slate-800">
              {(["blog", "project"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    update("type", t);
                    update("category", t === "blog" ? BLOG_CATEGORIES[1] : "AI Engineering");
                    if (t === "project" && !form.content.trim()) update("content", PROJECT_TEMPLATE);
                    if (t === "blog" && form.content === PROJECT_TEMPLATE) update("content", "");
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                    form.type === t
                      ? t === "blog" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t === "blog" ? "Blog post" : "Project"}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300 select-none">
              <input type="checkbox" checked={form.featured} onChange={(e) => update("featured", e.target.checked)} className="accent-cyan-500" />
              Featured (pin to top)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className={label}>Title *</label>
              <input
                className={input}
                value={form.title}
                placeholder="Building an AWS data pipeline for any business problem"
                onChange={(e) => {
                  update("title", e.target.value);
                  if (!slugTouched) update("slug", slugify(e.target.value));
                }}
              />
              {aiTitle && (
                <button onClick={() => { update("title", aiTitle); setAiTitle(""); }} className="mt-1 text-[11px] text-cyan-300 hover:underline text-left">
                  ✨ Use suggested title: {aiTitle}
                </button>
              )}
            </div>
            <div>
              <label className={label}>Slug (URL)</label>
              <input
                className={`${input} font-mono text-xs text-cyan-300`}
                value={form.slug}
                placeholder="auto-from-title"
                onChange={(e) => {
                  setSlugTouched(true);
                  update("slug", slugify(e.target.value).slice(0, 80) || "");
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={label}>{form.type === "blog" ? "Category" : "Area"}</label>
              {form.type === "blog" ? (
                <select className={input} value={form.category} onChange={(e) => update("category", e.target.value)}>
                  {BLOG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              ) : (
                <input className={input} value={form.category} onChange={(e) => update("category", e.target.value)} placeholder="AI Engineering" />
              )}
            </div>
            <div className="sm:col-span-2">
              <label className={label}>{form.type === "project" ? "Tech stack (comma-separated)" : "Tags (comma-separated)"}</label>
              <input className={`${input} font-mono text-xs`} value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder={form.type === "project" ? "Python, PySpark, AWS Glue, Claude, Next.js" : "AWS, Glue, PySpark, Athena"} />
            </div>
          </div>

          <div>
            <label className={label}>{form.type === "project" ? "Short description (shown on the project card)" : "Summary (shown on cards and in search results)"}</label>
            <textarea className={`${input} resize-none`} rows={2} value={form.summary} onChange={(e) => update("summary", e.target.value)} placeholder={form.type === "project" ? "What it is and what it does, in one or two lines." : "One or two sentences on what readers will learn."} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className={label}>Thumbnail</label>
              <ThumbnailPicker
                value={form.cover}
                previewSrc={form.cover ? blobMap[form.cover] : undefined}
                title={form.title}
                label={form.type === "project" ? form.status : form.category}
                seed={form.slug || slugify(form.title || "untitled")}
                onUpload={async (f) => { await uploadImage(f, true); }}
                onClear={() => update("cover", "")}
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className={label}>Date</label>
                <input type="date" className={`${input} font-mono text-xs`} value={form.date} onChange={(e) => update("date", e.target.value)} />
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">No thumbnail? A cover is generated from the title in your palette.</p>
            </div>
          </div>

          {form.type === "project" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={label}>Status</label>
                <select className={input} value={form.status} onChange={(e) => update("status", e.target.value)}>
                  {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={label}>GitHub repo URL</label>
                <input className={`${input} text-xs`} value={form.github} onChange={(e) => update("github", e.target.value)} placeholder="https://github.com/…" />
              </div>
              <div>
                <label className={label}>Live demo URL</label>
                <input className={`${input} text-xs`} value={form.demo} onChange={(e) => update("demo", e.target.value)} placeholder="https://…" />
              </div>
              <div className="sm:col-span-3">
                <label className={label}>Demo video URL (YouTube, Loom…)</label>
                <input className={`${input} text-xs`} value={form.video} onChange={(e) => update("video", e.target.value)} placeholder="https://www.loom.com/share/…" />
              </div>
              <div className="sm:col-span-3">
                <label className={label}>Screenshots</label>
                <div className="flex flex-wrap gap-2">
                  {form.screenshots.map((u) => (
                    <div key={u} className="relative w-28 aspect-video rounded-lg overflow-hidden border border-slate-800 group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={blobMap[u] || u} alt="" className="w-full h-full object-cover" />
                      <button onClick={() => update("screenshots", form.screenshots.filter((x) => x !== u))} className="absolute top-1 right-1 p-0.5 rounded bg-obsidian/80 text-rose-300 opacity-0 group-hover:opacity-100" title="Remove"><X className="w-3 h-3" /></button>
                    </div>
                  ))}
                  <button onClick={() => shotsRef.current?.click()} disabled={busy === "shots"} className="w-28 aspect-video rounded-lg border border-dashed border-slate-700 hover:border-cyan-400/60 text-slate-400 hover:text-cyan-300 flex flex-col items-center justify-center text-[11px]">
                    {busy === "shots" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} Add
                  </button>
                  <input ref={shotsRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addScreenshots(e.target.files); e.target.value = ""; }} />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <label className={label + " mb-0"}>{form.type === "project" ? "Full description" : "Content"}</label>
            <button onClick={() => importRef.current?.click()} disabled={busy === "import"} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200">
              {busy === "import" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileUp className="w-3.5 h-3.5 text-cyan-400" />} Import .md / .docx
            </button>
            <input ref={importRef} type="file" accept=".md,.markdown,.txt,.docx" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importDoc(f); e.target.value = ""; }} />
          </div>

          {/* Formatting toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-obsidian border border-slate-800">
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => snippet("h2")} className="px-2 py-1 rounded text-xs font-mono text-slate-300 hover:bg-slate-800" title="Heading">H2</button>
              <button onClick={() => snippet("h3")} className="px-2 py-1 rounded text-xs font-mono text-slate-300 hover:bg-slate-800" title="Sub-heading">H3</button>
              <button onClick={() => wrap("**")} className="px-2 py-1 rounded text-xs font-bold text-slate-300 hover:bg-slate-800" title="Bold (Ctrl+B)">B</button>
              <button onClick={() => wrap("*")} className="px-2 py-1 rounded text-xs italic text-slate-300 hover:bg-slate-800" title="Italic (Ctrl+I)">I</button>
              <button onClick={() => wrap("`", "`", "code")} className="px-2 py-1 rounded text-xs font-mono text-cyan-300 hover:bg-slate-800" title="Inline code">`c`</button>
              <button onClick={() => snippet("link")} className="px-2 py-1 rounded text-xs text-slate-300 hover:bg-slate-800">Link</button>
              <button onClick={() => snippet("list")} className="px-2 py-1 rounded text-xs text-slate-300 hover:bg-slate-800">List</button>
              <button onClick={() => snippet("quote")} className="px-2 py-1 rounded text-xs text-slate-300 hover:bg-slate-800">Quote</button>
              <button onClick={() => snippet("table")} className="px-2 py-1 rounded text-xs font-mono text-slate-300 hover:bg-slate-800">Table</button>
              <button onClick={() => snippet("code")} className="px-2 py-1 rounded text-xs font-mono text-cyan-300 hover:bg-slate-800" title="Code block">&lt;/&gt;</button>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => snippet("pyrun")} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-cyan-300">▶ Python</button>
              <button onClick={() => snippet("mermaid")} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-emerald-300">Diagram</button>
              <button onClick={() => fileRef.current?.click()} disabled={busy === "upload"} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1">
                {busy === "upload" ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImagePlus className="w-3 h-3" />} Image
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ""; }} />
            </div>
          </div>

          <textarea
            ref={editorRef}
            value={form.content}
            onChange={(e) => update("content", e.target.value)}
            onKeyDown={onEditorKey}
            onSelect={captureSelection}
            onPaste={onPaste}
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            spellCheck
            placeholder={"Write in Markdown…\n\n## Headings make sections\n```mermaid for architecture diagrams\n```python run for code readers can run\n\nPaste or drop images straight in."}
            className="w-full flex-1 min-h-[360px] p-4 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 text-sm font-mono text-slate-200 leading-relaxed outline-none resize-y"
          />
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 -mt-2">
            <span>{filePath}</span>
            <span>{form.content.trim().split(/\s+/).filter(Boolean).length} words • {readTime(form.content)}</span>
          </div>
        </div>

        {/* RIGHT: preview / AI writer */}
        <div className="bg-elevated border border-slate-800 rounded-2xl flex flex-col overflow-hidden min-w-0 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)]">
          <div className="px-3 py-2 border-b border-slate-800 bg-obsidian/70 flex items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-obsidian border border-slate-800">
              <button onClick={() => setTab("preview")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${tab === "preview" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"}`}>
                <Eye className="w-3.5 h-3.5 text-cyan-400" /> Live preview
              </button>
              <button onClick={() => setTab("ai")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${tab === "ai" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"}`}>
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Help me write
                {aiBusy && <Loader2 className="w-3 h-3 animate-spin" />}
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500 truncate hidden sm:block">{tab === "ai" ? `AI • ${status?.model || ""}` : filePath}</span>
          </div>

          {tab === "preview" ? (
            <div className="p-6 overflow-y-auto flex-1 max-h-[calc(100vh-14rem)]">
              <div className="mb-6 pb-5 border-b border-slate-800">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${form.type === "project" ? "bg-cyan-500/20 text-cyan-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                    {form.type === "project" ? `Project • ${form.status}` : form.category}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{form.date}</span>
                </div>
                <h1 className="text-2xl font-extrabold text-white leading-tight">{form.title || "Untitled"}</h1>
                {form.summary && <p className="mt-3 text-sm text-slate-300 border-l-2 border-cyan-500 pl-3">{form.summary}</p>}
                {tagList.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {tagList.map((t) => <span key={t} className="px-2 py-0.5 rounded text-[11px] font-mono bg-obsidian text-cyan-300 border border-slate-800">#{t}</span>)}
                  </div>
                )}
              </div>
              <ArticleBody html={previewHtml} />
            </div>
          ) : (
            <AiPanel
              {...{ status, aiOut, aiBusy, runAi, stopAi, topic, setTopic, notes, setNotes, heading, setHeading, diagramDesc, setDiagramDesc, codeDesc, setCodeDesc, codeLang, setCodeLang, instruction, setInstruction, hasSel, selection, form }}
              onInsert={() => { insertText(`\n${aiOut.trim()}\n`); setTab("preview"); }}
              onReplaceSel={() => { insertText(aiOut.trim(), { replace: selection }); setSelection({ start: 0, end: 0, text: "" }); setTab("preview"); }}
              onReplaceAll={() => { if (!form.content.trim() || confirm("Replace the whole draft with the AI output?")) { update("content", aiOut.trim() + "\n"); setTab("preview"); } }}
              onCopy={() => navigator.clipboard.writeText(aiOut).then(() => toast("Copied."))}
              onClear={() => setAiOut("")}
            />
          )}
        </div>
      </div>

      {/* Open drawer */}
      {showOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end" onClick={() => setShowOpen(false)}>
          <div className="w-full max-w-lg bg-elevated border-l border-slate-800 h-full flex flex-col animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-800 bg-obsidian flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Open an entry</h3>
              <button onClick={() => setShowOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {entries === null && <div className="text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading…</div>}
              {entries?.length === 0 && <div className="text-xs text-slate-500">Nothing here yet. Write your first post.</div>}
              {entries?.map((m) => (
                <div key={`${m.type}-${m.slug}`} className="group p-3 rounded-xl bg-obsidian border border-slate-800 hover:border-cyan-500/40 flex items-start justify-between gap-3">
                  <button onClick={() => openEntry(m)} className="text-left min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono mb-1">
                      <span className={m.type === "project" ? "text-cyan-400" : "text-emerald-400"}>{m.type.toUpperCase()}</span>
                      <span className={m.published ? "text-emerald-300" : "text-amber-300"}>{m.published ? "● live" : "○ draft"}</span>
                      <span className="text-slate-500">{m.date}</span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate">{m.title}</div>
                    <div className="text-xs text-slate-500 truncate">{m.summary}</div>
                  </button>
                  <button onClick={() => removeEntry(m)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 opacity-60 group-hover:opacity-100" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl text-xs sm:text-sm font-medium animate-reveal bg-elevated max-w-sm ${
            t.kind === "error" ? "border-rose-500/40 text-rose-200" : t.kind === "info" ? "border-cyan-500/40 text-cyan-200" : "border-emerald-500/40 text-emerald-200"
          }`}>
            {t.kind === "error" ? <AlertCircle className="w-4 h-4 shrink-0" /> : t.kind === "info" ? <Info className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{t.msg}</span>
            {t.link && <a href={t.link} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1 underline"><Github className="w-3.5 h-3.5" />commit</a>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

type AiProps = {
  status: Status | null; aiOut: string; aiBusy: string | null;
  runAi: (a: string, extra?: Record<string, unknown>) => void; stopAi: () => void;
  topic: string; setTopic: (v: string) => void; notes: string; setNotes: (v: string) => void;
  heading: string; setHeading: (v: string) => void; diagramDesc: string; setDiagramDesc: (v: string) => void;
  codeDesc: string; setCodeDesc: (v: string) => void; codeLang: string; setCodeLang: (v: string) => void;
  instruction: string; setInstruction: (v: string) => void; hasSel: boolean; selection: { text: string };
  form: Form; onInsert: () => void; onReplaceSel: () => void; onReplaceAll: () => void; onCopy: () => void; onClear: () => void;
};

function AiPanel(p: AiProps) {
  const busy = !!p.aiBusy;
  const Btn = ({ action, children, extra, disabled }: { action: string; children: React.ReactNode; extra?: Record<string, unknown>; disabled?: boolean }) => (
    <button onClick={() => p.runAi(action, extra)} disabled={busy || disabled} className={chip}>
      {p.aiBusy === action ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : null}
      {children}
    </button>
  );
  const box = "p-3 rounded-xl bg-obsidian border border-slate-800 space-y-2";
  const small = "w-full px-3 py-1.5 rounded-lg bg-elevated border border-slate-800 focus:border-cyan-500 text-xs text-white outline-none placeholder-slate-600";

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[calc(100vh-14rem)]">
      {!p.status?.ai && (
        <div className="px-3 py-2 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200">
          Add a free <code>GEMINI_API_KEY</code> (Google AI Studio) or <code>GROQ_API_KEY</code> to turn on Help me write.
        </div>
      )}

      <div className={box}>
        <div className="text-[11px] font-mono uppercase text-cyan-400">1 · Plan and draft</div>
        <input className={small} value={p.topic} onChange={(e) => p.setTopic(e.target.value)} placeholder={p.form.title || "Topic, e.g. SCD Type 2 with AWS Glue and Athena"} />
        <textarea className={`${small} resize-none`} rows={2} value={p.notes} onChange={(e) => p.setNotes(e.target.value)} placeholder="Your notes, angle or audience (optional): e.g. for interview prep, use an e-commerce example" />
        <div className="flex flex-wrap gap-1.5">
          <Btn action="outline">Outline</Btn>
          <Btn action="draft_post">Draft full post</Btn>
          <Btn action="meta" disabled={!p.form.content.trim()}>Summary + tags</Btn>
        </div>
        <div className="flex gap-1.5">
          <input className={small} value={p.heading} onChange={(e) => p.setHeading(e.target.value)} placeholder="Section heading to write, e.g. Handling late-arriving data" />
          <Btn action="draft_section" extra={{ heading: p.heading }} disabled={!p.heading.trim()}>Write</Btn>
        </div>
      </div>

      <div className={box}>
        <div className="text-[11px] font-mono uppercase text-cyan-400">
          2 · Rewrite selection {p.hasSel ? <span className="text-emerald-300 normal-case">({p.selection.text.length} chars selected)</span> : <span className="text-slate-500 normal-case">(select text in the editor first)</span>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[["improve", "Improve"], ["expand", "Expand"], ["simplify", "Simplify"], ["shorten", "Shorten"], ["fix", "Fix grammar"]].map(([m, l]) => (
            <Btn key={m} action="rewrite" extra={{ mode: m, selection: p.selection.text }} disabled={!p.hasSel}>{l}</Btn>
          ))}
        </div>
      </div>

      <div className={box}>
        <div className="text-[11px] font-mono uppercase text-cyan-400">3 · Diagrams and code</div>
        <div className="flex gap-1.5">
          <input className={small} value={p.diagramDesc} onChange={(e) => p.setDiagramDesc(e.target.value)} placeholder="Diagram: CDC from RDS via DMS to S3, Glue, Redshift" />
          <Btn action="diagram" extra={{ description: p.diagramDesc }} disabled={!p.diagramDesc.trim()}>Diagram</Btn>
        </div>
        <div className="flex gap-1.5">
          <select className={`${small.replace("w-full ", "")} w-28 shrink-0`} value={p.codeLang} onChange={(e) => p.setCodeLang(e.target.value)}>
            <option value="python">Python ▶</option><option value="sql">SQL</option><option value="pyspark">PySpark</option><option value="boto3 python">boto3</option><option value="terraform">Terraform</option>
          </select>
          <input className={small} value={p.codeDesc} onChange={(e) => p.setCodeDesc(e.target.value)} placeholder="Example: cohort retention table from orders" />
          <Btn action="code" extra={{ description: p.codeDesc, language: p.codeLang }} disabled={!p.codeDesc.trim()}>Code</Btn>
        </div>
      </div>

      <div className={box}>
        <div className="text-[11px] font-mono uppercase text-cyan-400">4 · Ask anything</div>
        <div className="flex gap-1.5">
          <input className={small} value={p.instruction} onChange={(e) => p.setInstruction(e.target.value)} placeholder="e.g. Add an interview-questions section at the end" />
          <Btn action="custom" extra={{ instruction: p.instruction, selection: p.selection.text }} disabled={!p.instruction.trim()}>Run</Btn>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-obsidian overflow-hidden">
        <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono uppercase text-emerald-400">Output</span>
          <div className="flex flex-wrap gap-1">
            {busy && <button onClick={p.stopAi} className={`${chip} text-rose-300`}><Square className="w-3 h-3 inline mr-1" />Stop</button>}
            <button onClick={p.onInsert} disabled={!p.aiOut || busy} className={chip}><CornerDownLeft className="w-3 h-3 inline mr-1" />Insert at cursor</button>
            <button onClick={p.onReplaceSel} disabled={!p.aiOut || busy || !p.hasSel} className={chip}><Replace className="w-3 h-3 inline mr-1" />Replace selection</button>
            <button onClick={p.onReplaceAll} disabled={!p.aiOut || busy} className={chip}>Use as draft</button>
            <button onClick={p.onCopy} disabled={!p.aiOut} className={chip}><Copy className="w-3 h-3" /></button>
            <button onClick={p.onClear} disabled={!p.aiOut || busy} className={chip}><X className="w-3 h-3" /></button>
          </div>
        </div>
        <pre className="p-3 text-xs font-mono text-slate-200 whitespace-pre-wrap min-h-[140px] max-h-[420px] overflow-y-auto">
          {p.aiOut || <span className="text-slate-600">AI output appears here. Review it, then insert it into your draft. Look for [TODO] markers where your own numbers or experience belong.</span>}
        </pre>
      </div>
    </div>
  );
}
