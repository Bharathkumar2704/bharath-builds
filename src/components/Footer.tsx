import Link from "next/link";
import { Lock } from "lucide-react";
import { profile } from "@/lib/profile";
import Social from "./Social";

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs font-mono text-slate-500 text-center sm:text-left">
          © {new Date().getFullYear()} {profile.name} · {profile.location}
        </div>
        <div className="flex items-center gap-5 text-xs font-mono text-slate-500">
          <Link href="/?tab=blog" className="hover:text-cyan-300">Blog</Link>
          <Link href="/?tab=projects" className="hover:text-cyan-300">Projects</Link>
          <Link href="/?tab=about" className="hover:text-cyan-300">About</Link>
          <Social size="sm" withEmail />
          <Link href="/studio" title="Owner sign-in" aria-label="Owner sign-in" className="text-slate-700 hover:text-slate-400"><Lock className="w-3.5 h-3.5" /></Link>
        </div>
      </div>
    </footer>
  );
}
