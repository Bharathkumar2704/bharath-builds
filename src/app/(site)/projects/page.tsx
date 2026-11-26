import type { Metadata } from "next";
import Feed from "@/components/Feed";
import { getEntries, toMeta } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description: "Portfolio projects combining data engineering, data analysis and AI engineering.",
};

export default function ProjectsPage() {
  const items = getEntries("project").map(toMeta);
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <div className="text-xs font-mono text-cyan-400 mb-2">// BUILDS</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Projects</h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl">
          Each project combines data engineering, data analysis and an AI layer. Models and simulators compute the numbers; the LLM orchestrates, retrieves and explains. Every project has an eval set.
        </p>
      </div>
      <Feed items={items} initialType="project" showTypeTabs={false} />
    </main>
  );
}
