import type { Metadata } from "next";
import Link from "next/link";
import { Database, BarChart3, Network, Cloud, Bot, Github, Linkedin, Mail } from "lucide-react";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About", description: `About ${site.name}` };

// Edit this page freely. It's plain JSX: change the text and push.
const AREAS = [
  { icon: BarChart3, title: "Data analysis", text: "EDA, statistics, A/B tests, cohort and funnel analysis, SQL window functions, dashboards that lead to decisions." },
  { icon: Database, title: "Data engineering", text: "Batch and streaming pipelines, medallion (bronze/silver/gold) modelling, Airflow, dbt, Spark, data quality and testing." },
  { icon: Network, title: "System design", text: "Scalability, caching, queues, sharding, consistency trade-offs, and designing real systems end to end." },
  { icon: Cloud, title: "AWS solutions architecture", text: "S3, Glue, Athena, Redshift, Kinesis, Lambda, IAM and VPC: building well-architected, cost-aware platforms." },
  { icon: Bot, title: "AI engineering", text: "Claude agents with tools, RAG, MCP servers and evals, built on top of a solid data foundation." },
];

export default function AboutPage() {
  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-xs font-mono text-cyan-400 mb-2">// ABOUT</div>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">{site.name}</h1>
      <p className="mt-2 font-mono text-sm text-emerald-300">{site.tagline}</p>

      <div className="mt-6 space-y-4 text-slate-300 leading-relaxed">
        <p>
          I&apos;m a data engineer moving deeper into AI engineering. My background is production data work: AWS, Airflow, dbt and
          MLflow. I use that foundation to build AI systems that are reliable, measurable and cheap to run.
        </p>
        <p>
          The rule I follow in every project: <strong className="text-white">models, simulators and rules engines compute the numbers; the LLM orchestrates, retrieves and explains.</strong>{" "}
          And every project ships with an eval set, so claims come with evidence.
        </p>
        <p>This site is where I write about what I learn and show what I build.</p>
      </div>

      <h2 className="mt-12 mb-4 text-lg font-bold text-white">What I write about</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {AREAS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="p-5 rounded-2xl bg-elevated border border-slate-800">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-white">{title}</h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-12 mb-4 text-lg font-bold text-white">Get in touch</h2>
      <div className="flex flex-wrap gap-3">
        <a href={site.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-800 text-sm text-slate-200">
          <Github className="w-4 h-4" /> GitHub
        </a>
        {site.linkedin && (
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-800 text-sm text-slate-200">
            <Linkedin className="w-4 h-4" /> LinkedIn
          </a>
        )}
        {site.email && (
          <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated hover:bg-slate-800 border border-slate-800 text-sm text-slate-200">
            <Mail className="w-4 h-4" /> Email
          </a>
        )}
        <Link href="/projects" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-sm font-bold">
          See my projects
        </Link>
      </div>
    </main>
  );
}
