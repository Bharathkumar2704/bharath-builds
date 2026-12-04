import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getEntries } from "@/lib/content";
import { profile } from "@/lib/profile";
import { entryUrl } from "@/lib/types";

/**
 * The chatbot's knowledge: the CV, profile, published projects and published blog posts,
 * split into sections (by ## heading) and searched with BM25. Small enough to rebuild per instance.
 */
export interface Chunk {
  id: string;
  title: string; // document title
  section: string;
  url: string;
  kind: "cv" | "profile" | "project" | "blog";
  text: string;
  tokens: string[];
}

const STOP = new Set(
  "the a an and or for of to in on at by with from as is are was were be been has have had this that these those it its into using use used how what when where why which who whom his her he she they them their you your i me my we our about can could would should will do does did not no yes than then there here also just more most very".split(" ")
);

export function tokenize(text: string) {
  return (text || "")
    .toLowerCase()
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length > 1 && !STOP.has(w));
}

function splitSections(md: string) {
  const parts = md.split(/^##\s+/m);
  const out: { section: string; body: string }[] = [];
  parts.forEach((p, i) => {
    const t = p.trim();
    if (!t) return;
    if (i === 0 && !md.trimStart().startsWith("## ")) out.push({ section: "Overview", body: t });
    else {
      const [head, ...rest] = t.split("\n");
      out.push({ section: head.trim(), body: rest.join("\n").trim() });
    }
  });
  return out;
}

let cache: Chunk[] | null = null;

export function getChunks(): Chunk[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const chunks: Chunk[] = [];
  const add = (c: Omit<Chunk, "tokens">) => {
    if (c.text.trim().length < 20) return;
    chunks.push({ ...c, tokens: tokenize(`${c.title} ${c.section} ${c.text}`) });
  };

  // Profile (always useful context)
  add({
    id: "profile",
    title: "About Bharath",
    section: "Profile",
    url: "/?tab=about",
    kind: "profile",
    text: [
      `${profile.name}, ${profile.title}, ${profile.location}. ${profile.openToWork.enabled ? profile.openToWork.text + "." : ""}`,
      profile.intro,
      ...profile.about,
      "Skills: " + profile.skills.map((g) => `${g.group}: ${g.items.join(", ")}`).join("; "),
      "Certifications: " + profile.certifications.map((c) => `${c.name} (${c.issuer})`).join("; "),
      `Contact: LinkedIn ${profile.links.linkedin}, GitHub ${profile.links.github}, email ${profile.links.email}.`,
    ].join("\n"),
  });
  profile.experience.forEach((x, i) =>
    add({ id: `exp-${i}`, title: "About Bharath", section: `${x.role} at ${x.company} (${x.period})`, url: "/?tab=about", kind: "profile", text: x.points.join("\n") })
  );

  // CV text
  try {
    const cv = fs.readFileSync(path.join(process.cwd(), "content/about/cv.md"), "utf8");
    const paras = cv.split(/\n(?=[A-Z][A-Z &/-]{4,}\n)/); // split on ALL-CAPS CV headings
    paras.forEach((p, i) => add({ id: `cv-${i}`, title: "CV", section: p.split("\n")[0].trim().slice(0, 60) || "CV", url: profile.cv, kind: "cv", text: p }));
  } catch {
    /* no CV text yet */
  }

  // Projects and blogs
  for (const e of getEntries()) {
    const kind = e.type === "project" ? "project" : "blog";
    const meta = `${e.type === "project" ? "Project" : "Blog post"}: ${e.title}. ${e.summary} Tags: ${e.tags.join(", ")}.${e.status ? ` Status: ${e.status}.` : ""}${e.github ? ` Code: ${e.github}.` : ""}${e.demo ? ` Demo: ${e.demo}.` : ""} Published ${e.date}.`;
    add({ id: `${e.type}-${e.slug}-meta`, title: e.title, section: "Summary", url: entryUrl(e), kind, text: meta });
    splitSections(e.content).forEach((s, i) =>
      add({ id: `${e.type}-${e.slug}-${i}`, title: e.title, section: s.section, url: entryUrl(e), kind, text: s.body.slice(0, 4000) })
    );
  }
  cache = chunks;
  return chunks;
}

/** BM25 search. Returns the best chunks for the query. */
export function search(query: string, k = 8): Chunk[] {
  const chunks = getChunks();
  const q = [...new Set(tokenize(query))];
  if (!q.length) return chunks.filter((c) => c.kind === "profile").slice(0, k);
  const N = chunks.length;
  const avg = chunks.reduce((s, c) => s + c.tokens.length, 0) / Math.max(1, N);
  const df: Record<string, number> = {};
  q.forEach((t) => (df[t] = chunks.filter((c) => c.tokens.includes(t)).length));
  const k1 = 1.4, b = 0.75;
  return chunks
    .map((c) => {
      const tf: Record<string, number> = {};
      c.tokens.forEach((t) => (tf[t] = (tf[t] || 0) + 1));
      let score = 0;
      q.forEach((t) => {
        const f = tf[t] || 0;
        if (!f) return;
        const idf = Math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5));
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * c.tokens.length) / avg)));
      });
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.c);
}

/** A compact list of everything published, so the bot knows what exists even if search misses it. */
export function catalog() {
  return getEntries()
    .map((e) => `- ${e.type === "project" ? "Project" : "Post"}: ${e.title} (${entryUrl(e)}): ${e.summary}`)
    .join("\n");
}
