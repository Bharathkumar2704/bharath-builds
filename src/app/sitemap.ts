import type { MetadataRoute } from "next";
import { getEntries } from "@/lib/content";
import { entryUrl } from "@/lib/types";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const pages = ["", "/?tab=projects", "/?tab=about"].map((p) => ({ url: `${base}${p}` }));
  const entries = getEntries().map((e) => ({ url: `${base}${entryUrl(e)}`, lastModified: e.date }));
  return [...pages, ...entries];
}
