"use client";
import { useEffect, useRef } from "react";
import { runPython } from "@/lib/pyodide";

let mermaidReady: Promise<typeof import("mermaid").default> | null = null;
function getMermaid() {
  if (!mermaidReady) {
    mermaidReady = import("mermaid").then((m) => {
      m.default.initialize({
        startOnLoad: false,
        theme: "base",
        securityLevel: "strict",
        themeVariables: {
          darkMode: true,
          background: "#090d16",
          primaryColor: "#0c2f3a",
          primaryTextColor: "#f8fafc",
          primaryBorderColor: "#22d3ee",
          lineColor: "#34d399",
          secondaryColor: "#064e3b",
          tertiaryColor: "#111827",
          clusterBkg: "#0f172a",
          clusterBorder: "#1e293b",
          edgeLabelBackground: "#111827",
          fontFamily: "JetBrains Mono, monospace",
        },
      });
      return m.default;
    });
  }
  return mermaidReady;
}

let mermaidCounter = 0;

async function renderMermaid(root: HTMLElement) {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(".mermaid-block:not([data-done])"));
  if (!nodes.length) return;
  const mermaid = await getMermaid();
  await document.fonts?.ready; // measure labels with the real font
  for (const node of nodes) {
    node.setAttribute("data-done", "1");
    const src = decodeURIComponent(node.dataset.src || "");
    try {
      const { svg } = await mermaid.render(`mmd-${++mermaidCounter}`, src);
      node.innerHTML = svg;
    } catch (err) {
      node.innerHTML = `<div class="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs font-mono text-rose-300">Diagram syntax error: ${
        (err as Error)?.message?.split("\n")[0] || "check Mermaid syntax"
      }</div>`;
    }
  }
}

function mountRunners(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>(".py-runner:not([data-done])").forEach((box) => {
    box.setAttribute("data-done", "1");
    const original = decodeURIComponent(box.dataset.src || "");
    const head = box.querySelector(".block-head")!;
    box.querySelector("pre")?.remove();

    const actions = document.createElement("div");
    actions.className = "flex items-center gap-1.5";
    const reset = document.createElement("button");
    reset.className = "py-btn";
    reset.type = "button";
    reset.textContent = "Reset";
    const run = document.createElement("button");
    run.className = "py-btn primary";
    run.type = "button";
    run.textContent = "▶ Run";
    actions.append(reset, run);
    head.append(actions);

    const editor = document.createElement("textarea");
    editor.className = "py-editor";
    editor.spellcheck = false;
    editor.value = original;
    editor.rows = Math.min(24, Math.max(4, original.split("\n").length + 1));
    editor.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        editor.setRangeText("    ", editor.selectionStart, editor.selectionEnd, "end");
      } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        run.click();
      }
    });
    box.append(editor);

    const out = document.createElement("div");
    out.className = "py-output";
    out.hidden = true;
    box.append(out);

    reset.onclick = () => {
      editor.value = original;
      out.hidden = true;
    };
    run.onclick = async () => {
      run.disabled = true;
      out.hidden = false;
      out.textContent = "";
      const status = document.createElement("div");
      status.className = "text-slate-500";
      out.append(status);
      try {
        const r = await runPython(editor.value, (s) => (status.textContent = s));
        status.remove();
        const text = [r.stdout, r.result && !r.stdout.endsWith(r.result) ? r.result : ""].filter(Boolean).join("\n");
        if (text) out.append(document.createTextNode(text));
        if (r.stderr) {
          const err = document.createElement("div");
          err.className = "err";
          err.textContent = r.stderr;
          out.append(err);
        }
        r.images.forEach((b64) => {
          const img = document.createElement("img");
          img.src = `data:image/png;base64,${b64}`;
          img.alt = "Plot output";
          out.append(img);
        });
        if (!text && !r.stderr && !r.images.length) out.append(document.createTextNode("✓ Ran with no output. Use print() to show values."));
      } catch (e) {
        status.className = "err";
        status.textContent = String((e as Error)?.message || e);
      } finally {
        run.disabled = false;
      }
    };
  });
}

/** Renders pre-built Markdown HTML and brings Mermaid diagrams, ▶ Run Python blocks and copy buttons to life. */
export default function ArticleBody({ html, className = "" }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    renderMermaid(root);
    mountRunners(root);
  }, [html]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-copy]");
      if (!btn) return;
      navigator.clipboard?.writeText(decodeURIComponent(btn.dataset.copy || "")).then(() => {
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = "Copy"), 1600);
      });
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);

  return <div ref={ref} className={`prose-studio ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
