import { Github, Linkedin, Mail } from "lucide-react";
import { profile } from "@/lib/profile";

export default function Social({ size = "md", withEmail = false }: { size?: "sm" | "md"; withEmail?: boolean }) {
  const box = size === "sm" ? "w-8 h-8" : "w-10 h-10";
  const icon = size === "sm" ? "w-4 h-4" : "w-[18px] h-[18px]";
  const cls = `${box} rounded-xl bg-elevated border border-slate-800 hover:border-cyan-400/60 hover:text-cyan-300 hover:-translate-y-0.5 text-slate-300 flex items-center justify-center transition-all`;
  return (
    <div className="flex items-center gap-2">
      <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn" className={cls}>
        <Linkedin className={icon} />
      </a>
      <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" className={cls}>
        <Github className={icon} />
      </a>
      {withEmail && (
        <a href={`mailto:${profile.links.email}`} aria-label="Email" title="Email" className={cls}>
          <Mail className={icon} />
        </a>
      )}
    </div>
  );
}
