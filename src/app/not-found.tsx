import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24">
      <div className="text-xs font-mono text-cyan-400 mb-2">// 404</div>
      <h1 className="text-3xl font-extrabold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">That page doesn&apos;t exist or hasn&apos;t been published yet.</p>
      <Link href="/" className="mt-6 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-sm font-bold">Back home</Link>
    </main>
  );
}
