import type { Entry } from "./types";

export function slugify(str: string) {
  return (
    (str || "untitled")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "untitled"
  );
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function readTime(text: string) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 200))} min read`;
}

export function countDiagrams(md: string) {
  return (md.match(/```mermaid/gi) || []).length;
}

export function countRunnable(md: string) {
  return (md.match(/```python[ -]run/gi) || []).length;
}

function yamlValue(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => JSON.stringify(String(x))).join(", ")}]`;
  if (typeof v === "boolean" || typeof v === "number") return String(v);
  return JSON.stringify(String(v ?? ""));
}

/** Serialise an entry to Markdown with YAML frontmatter. Works in browser and server. */
export function toMarkdownFile(e: Entry) {
  const fm: Record<string, unknown> = {
    title: e.title,
    slug: e.slug,
    type: e.type,
    category: e.category,
    tags: e.tags,
    summary: e.summary,
    date: e.date,
    published: e.published,
  };
  if (e.cover) fm.cover = e.cover;
  if (e.featured) fm.featured = true;
  if (e.type === "project") {
    if (e.status) fm.status = e.status;
    if (e.github) fm.github = e.github;
    if (e.demo) fm.demo = e.demo;
    if (e.video) fm.video = e.video;
    if (e.screenshots?.length) fm.screenshots = e.screenshots;
  }
  const yaml = Object.entries(fm)
    .map(([k, v]) => `${k}: ${yamlValue(v)}`)
    .join("\n");
  return `---\n${yaml}\n---\n\n${e.content.trim()}\n`;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}
