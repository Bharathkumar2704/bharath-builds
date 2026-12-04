// Used when a post or project has no thumbnail: a palette-coloured cover built from the title.
const GRADIENTS = [
  "from-cyan-900 via-slate-900 to-emerald-900",
  "from-slate-900 via-cyan-950 to-teal-800",
  "from-emerald-900 via-slate-900 to-cyan-900",
  "from-teal-900 via-slate-950 to-sky-900",
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export default function AutoCover({
  title, label, seed, large = false, tags,
}: { title: string; label: string; seed: string; large?: boolean; tags?: string[] }) {
  const h = hash(seed);
  const grad = GRADIENTS[h % GRADIENTS.length];
  const angle = (h % 5) * 18 - 36;
  return (
    <div className={`w-full h-full bg-gradient-to-br ${grad} relative overflow-hidden flex flex-col justify-end ${large ? "p-8 sm:p-10" : "p-5"}`}>
      <div className="absolute inset-0 opacity-30 hero-grid" />
      <div
        className="absolute -right-10 -top-10 w-48 h-48 rounded-full border border-cyan-300/20"
        style={{ transform: `rotate(${angle}deg) scale(${large ? 1.8 : 1})` }}
      />
      <div className="absolute right-6 top-6 w-20 h-20 rounded-2xl border border-emerald-300/20 rotate-12" />
      <div className={`relative z-10 font-mono uppercase tracking-widest text-cyan-300/80 ${large ? "text-xs" : "text-[10px]"}`}>// {label}</div>
      {tags?.length ? (
        // Title is already shown next to the cover, so show the stack instead.
        <div className={`relative z-10 flex flex-wrap gap-x-3 gap-y-1 font-mono font-semibold ${large ? "text-xl sm:text-3xl mt-2" : "text-sm mt-1.5"}`}>
          {tags.slice(0, large ? 5 : 3).map((t, i) => (
            <span key={t} className={i % 2 ? "text-emerald-300/90" : "text-white/90"}>{t}</span>
          ))}
        </div>
      ) : (
        <div className={`relative z-10 font-extrabold text-white/95 leading-tight line-clamp-2 ${large ? "text-2xl sm:text-4xl mt-2" : "text-base mt-1"}`}>{title}</div>
      )}
    </div>
  );
}
