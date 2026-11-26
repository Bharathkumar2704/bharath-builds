import Link from "next/link";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-500">
        <span>
          © {new Date().getFullYear()} {site.name}
        </span>
        <div className="flex items-center gap-4">
          <Link href="/blog" className="hover:text-cyan-300">Blog</Link>
          <Link href="/projects" className="hover:text-cyan-300">Projects</Link>
          <a href={site.github} target="_blank" rel="noopener noreferrer" className="hover:text-cyan-300">GitHub</a>
          {site.linkedin && (
            <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-cyan-300">LinkedIn</a>
          )}
          <Link href="/studio" className="hover:text-emerald-300">Studio ↗</Link>
        </div>
      </div>
    </footer>
  );
}
