import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Entry, EntryMeta, EntryType } from "./types";
import { countDiagrams, countRunnable, readTime } from "./util";

const ROOT = path.join(process.cwd(), "content");

/** Parse a Markdown file (string) into an Entry. Used by the site and the Studio API. */
export function parseEntry(raw: string, type: EntryType, fallbackSlug: string): Entry {
  const { data, content } = matter(raw);
  const toDate = (v: unknown) =>
    v instanceof Date ? v.toISOString().slice(0, 10) : String(v || "").slice(0, 10);
  return {
    type,
    slug: String(data.slug || fallbackSlug),
    title: String(data.title || fallbackSlug),
    summary: String(data.summary || ""),
    category: String(data.category || (type === "blog" ? "Data Engineering" : "AI Engineering")),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    date: toDate(data.date) || "1970-01-01",
    cover: data.cover ? String(data.cover) : undefined,
    published: data.published === true,
    featured: data.featured === true,
    status: data.status ? String(data.status) : undefined,
    github: data.github ? String(data.github) : undefined,
    demo: data.demo ? String(data.demo) : undefined,
    video: data.video ? String(data.video) : undefined,
    screenshots: Array.isArray(data.screenshots) ? data.screenshots.map(String) : [],
    content,
    readTime: readTime(content),
    diagrams: countDiagrams(content),
    runnable: countRunnable(content),
  };
}

function readDir(type: EntryType): Entry[] {
  const dir = path.join(ROOT, type === "blog" ? "blogs" : "projects");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parseEntry(fs.readFileSync(path.join(dir, f), "utf8"), type, f.replace(/\.md$/, "")));
}

/** All published entries, newest first. Drafts (published: false) never reach the public site. */
export function getEntries(type?: EntryType): Entry[] {
  const all = [...(type !== "project" ? readDir("blog") : []), ...(type !== "blog" ? readDir("project") : [])];
  return all
    .filter((e) => e.published)
    .sort((a, b) => (a.featured === b.featured ? b.date.localeCompare(a.date) : a.featured ? -1 : 1));
}

export function getEntry(type: EntryType, slug: string): Entry | undefined {
  return getEntries(type).find((e) => e.slug === slug);
}

export function toMeta(e: Entry): EntryMeta {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { content, ...meta } = e;
  return meta;
}

/** Related entries by shared tags/category. */
export function getRelated(entry: Entry, limit = 3): EntryMeta[] {
  const tags = new Set(entry.tags.map((t) => t.toLowerCase()));
  return getEntries()
    .filter((e) => !(e.slug === entry.slug && e.type === entry.type))
    .map((e) => {
      const shared = e.tags.filter((t) => tags.has(t.toLowerCase())).length;
      const score = shared * 2 + (e.category === entry.category ? 1 : 0);
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => toMeta(x.e));
}
