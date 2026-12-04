"use client";
import { useEffect, useRef } from "react";
import { MessageCircle } from "lucide-react";

/** GitHub Discussions comments via giscus.app. Hidden until the NEXT_PUBLIC_GISCUS_* variables are set. */
export default function Comments({ term }: { term: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const repo = process.env.NEXT_PUBLIC_GISCUS_REPO;
  const repoId = process.env.NEXT_PUBLIC_GISCUS_REPO_ID;
  const category = process.env.NEXT_PUBLIC_GISCUS_CATEGORY || "Comments";
  const categoryId = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID;

  useEffect(() => {
    const el = ref.current;
    if (!el || !repo || !repoId || !categoryId) return;
    el.innerHTML = "";
    const s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    Object.entries({
      "data-repo": repo,
      "data-repo-id": repoId,
      "data-category": category,
      "data-category-id": categoryId,
      "data-mapping": "specific",
      "data-term": term,
      "data-strict": "1",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": "top",
      "data-theme": "transparent_dark",
      "data-lang": "en",
      "data-loading": "lazy",
    }).forEach(([k, v]) => s.setAttribute(k, v));
    el.appendChild(s);
  }, [repo, repoId, category, categoryId, term]);

  if (!repo || !repoId || !categoryId) return null;
  return (
    <section className="mt-14 pt-8 border-t border-slate-800">
      <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-2 mb-4">
        <MessageCircle className="w-4 h-4" /> Comments
      </h3>
      <div ref={ref} />
    </section>
  );
}
