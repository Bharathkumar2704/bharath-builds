"use client";
// Loads Pyodide (CPython compiled to WebAssembly) from the jsDelivr CDN, once per page.
export const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = process.env.NEXT_PUBLIC_PYODIDE_INDEX_URL || `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Pyodide = any;
let loading: Promise<Pyodide> | null = null;

export function loadPyodideOnce(): Promise<Pyodide> {
  if (loading) return loading;
  loading = new Promise<Pyodide>((resolve, reject) => {
    const w = window as any;
    const start = async () => {
      try {
        const py = await w.loadPyodide({ indexURL: INDEX_URL });
        resolve(py);
      } catch (e) {
        loading = null;
        reject(e);
      }
    };
    if (w.loadPyodide) return void start();
    const s = document.createElement("script");
    s.src = `${INDEX_URL}pyodide.js`;
    s.onload = start;
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not download the Python runtime. Check your connection."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

const PRELUDE = `
import os, sys, io, base64, warnings
os.environ["MPLBACKEND"] = "AGG"
warnings.filterwarnings("ignore", category=DeprecationWarning)
warnings.filterwarnings("ignore", category=FutureWarning)
`;

const COLLECT_FIGURES = `
_figs = []
if "matplotlib.pyplot" in sys.modules:
    import matplotlib.pyplot as _plt
    for _n in _plt.get_fignums():
        _buf = io.BytesIO()
        _plt.figure(_n).savefig(_buf, format="png", bbox_inches="tight", dpi=110)
        _figs.append(base64.b64encode(_buf.getvalue()).decode())
    _plt.close("all")
_figs
`;

export interface RunResult {
  stdout: string;
  stderr: string;
  result?: string;
  images: string[]; // base64 PNGs
}

/** Run Python code. Imports (pandas, numpy, matplotlib, ...) are installed automatically. */
export async function runPython(code: string, onStatus?: (s: string) => void): Promise<RunResult> {
  onStatus?.("Loading Python (first run takes a few seconds)…");
  const py = await loadPyodideOnce();
  onStatus?.("Installing packages (first run only)…");
  // Keep package download messages out of the reader's output.
  await py.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: () => {} });
  let stdout = "";
  let stderr = "";
  py.setStdout({ batched: (s: string) => (stdout += s + "\n") });
  py.setStderr({ batched: (s: string) => (stderr += s + "\n") });
  onStatus?.("Running…");
  await py.runPythonAsync(PRELUDE);
  let result: string | undefined;
  try {
    const value = await py.runPythonAsync(code);
    if (value !== undefined && value !== null) {
      const text = String(value?.toString ? value.toString() : value);
      // Hide noise like "Text(0.5, 1.0, 'title')" from a trailing matplotlib call
      if (!/^(<|Text\(|Line2D|Legend\b|\[<)/.test(text)) result = text;
      value?.destroy?.();
    }
  } catch (e: any) {
    stderr += String(e?.message || e);
  }
  let images: string[] = [];
  try {
    const figs = await py.runPythonAsync(COLLECT_FIGURES);
    images = figs.toJs();
    figs.destroy?.();
  } catch {
    /* no figures */
  }
  return { stdout: stdout.trimEnd(), stderr: stderr.trimEnd(), result, images };
}
