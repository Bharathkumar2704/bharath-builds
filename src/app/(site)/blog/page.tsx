import type { Metadata } from "next";
import Feed from "@/components/Feed";
import { getEntries, toMeta } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles on data analysis, data engineering, system design and AWS solutions architecture.",
};

export default function BlogPage() {
  const items = getEntries("blog").map(toMeta);
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <div className="text-xs font-mono text-emerald-400 mb-2">// WRITING</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Blog</h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl">
          Data analysis, data engineering, system design and AWS architecture, explained step by step with diagrams and code you can run.
        </p>
      </div>
      <Feed items={items} initialType="blog" showTypeTabs={false} />
    </main>
  );
}
