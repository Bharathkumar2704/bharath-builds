"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, X, Check, ZoomIn, Loader2, Trash2 } from "lucide-react";
import AutoCover from "../AutoCover";

/**
 * Thumbnail picker with a 16:9 crop: drag to position, slider to zoom.
 * Exports a 1600x900 WebP and hands it to onUpload.
 */
export default function ThumbnailPicker({
  value, previewSrc, title, label, seed, onUpload, onClear,
}: {
  value: string; previewSrc?: string; title: string; label: string; seed: string;
  onUpload: (file: File) => Promise<void>; onClear: () => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!src) return;
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = src;
  }, [src]);

  const pick = (f?: File) => {
    if (!f || !f.type.startsWith("image/")) return;
    setZoom(1);
    setPos({ x: 0, y: 0 });
    setImg(null);
    setSrc(URL.createObjectURL(f));
  };

  // Geometry: image covers the frame at zoom 1; pos is the offset in frame pixels.
  const geom = () => {
    const f = frameRef.current!.getBoundingClientRect();
    const base = Math.max(f.width / img!.width, f.height / img!.height);
    const w = img!.width * base * zoom;
    const h = img!.height * base * zoom;
    const maxX = (w - f.width) / 2;
    const maxY = (h - f.height) / 2;
    return { f, w, h, maxX, maxY };
  };
  const clamp = (p: { x: number; y: number }) => {
    if (!img || !frameRef.current) return p;
    const { maxX, maxY } = geom();
    return { x: Math.max(-maxX, Math.min(maxX, p.x)), y: Math.max(-maxY, Math.min(maxY, p.y)) };
  };
  useEffect(() => setPos((p) => clamp(p)), [zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!img || !frameRef.current) return;
    setBusy(true);
    try {
      const { f, w, h } = geom();
      const W = 1600, H = 900, s = W / f.width;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, W, H);
      const left = (f.width - w) / 2 + pos.x;
      const top = (f.height - h) / 2 + pos.y;
      ctx.drawImage(img, left * s, top * s, w * s, h * s);
      const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/webp", 0.86));
      await onUpload(new File([blob], `${seed || "thumbnail"}-cover.webp`, { type: "image/webp" }));
      setSrc(null);
    } finally {
      setBusy(false);
    }
  };

  const shown = previewSrc || value;
  return (
    <div>
      <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-slate-800 group">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="w-full h-full object-cover" />
        ) : (
          <AutoCover title={title || "Your title here"} label={label} seed={seed || "x"} />
        )}
        <div className="absolute inset-0 bg-obsidian/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-bold">
            <ImagePlus className="w-4 h-4" /> {shown ? "Change" : "Upload thumbnail"}
          </button>
          {shown && (
            <button type="button" onClick={onClear} className="p-2 rounded-xl bg-slate-800 text-rose-300" title="Remove (use auto cover)">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        {!shown && <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-obsidian/80 text-[10px] font-mono text-slate-400">auto cover</span>}
      </div>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />

      <AnimatePresence>
        {src && (
          <motion.div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-3xl bg-elevated border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white">Crop thumbnail (16:9)</h3>
                <button onClick={() => setSrc(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"><X className="w-4 h-4" /></button>
              </div>
              <div
                ref={frameRef}
                className="relative aspect-[16/9] rounded-xl overflow-hidden bg-obsidian cursor-grab active:cursor-grabbing touch-none select-none"
                onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; }}
                onPointerMove={(e) => { if (!drag.current) return; setPos(clamp({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y })); }}
                onPointerUp={() => (drag.current = null)}
                onWheel={(e) => setZoom((z) => Math.max(1, Math.min(3, z - e.deltaY * 0.001)))}
              >
                {img && frameRef.current && (() => {
                  const { f, w, h } = geom();
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt="" draggable={false} className="absolute max-w-none pointer-events-none" style={{ width: w, height: h, left: (f.width - w) / 2 + pos.x, top: (f.height - h) / 2 + pos.y }} />
                  );
                })()}
                <div className="absolute inset-0 pointer-events-none border-2 border-cyan-400/60 rounded-xl" />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <ZoomIn className="w-4 h-4 text-slate-400" />
                <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-cyan-400" />
                <button onClick={save} disabled={busy || !img} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-sm font-bold disabled:opacity-60">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Use thumbnail
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Drag to position, scroll or use the slider to zoom.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
