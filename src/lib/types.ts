export type EntryType = "blog" | "project";

export const BLOG_CATEGORIES = [
  "Data Analysis",
  "Data Engineering",
  "System Design",
  "AWS Solutions Architect",
  "AI Engineering",
] as const;

export const PROJECT_STATUSES = ["Live", "Building", "Prototype", "Concept"] as const;

export interface EntryMeta {
  type: EntryType;
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  date: string; // YYYY-MM-DD
  cover?: string;
  published: boolean;
  featured?: boolean;
  // projects
  status?: string;
  github?: string;
  demo?: string;
  video?: string;
  screenshots?: string[];
  // derived
  readTime?: string;
  diagrams?: number;
  runnable?: number;
}

export interface Entry extends EntryMeta {
  content: string; // markdown body without frontmatter
}

export function entryUrl(e: Pick<EntryMeta, "type" | "slug">) {
  return e.type === "blog" ? `/blog/${e.slug}` : `/projects/${e.slug}`;
}

export function entryPath(type: EntryType, slug: string) {
  return `content/${type === "blog" ? "blogs" : "projects"}/${slug}.md`;
}

/** Shared name so the card thumbnail animates into the article cover. */
export const coverName = (e: Pick<EntryMeta, "type" | "slug">) => `cover-${e.type}-${e.slug}`;
