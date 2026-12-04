"use client";
import { Pencil } from "lucide-react";
import { useOwner } from "./useOwner";

export default function OwnerEdit({ type, slug }: { type: string; slug: string }) {
  const owner = useOwner();
  if (!owner) return null;
  return (
    <a href={`/studio?edit=${type}/${slug}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
      <Pencil className="w-3.5 h-3.5" /> Edit
    </a>
  );
}
