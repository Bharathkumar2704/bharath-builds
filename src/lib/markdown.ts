import { Marked } from "marked";
import { slugify } from "./util";

export function escapeHtml(str: string) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function makeMarked(safe = false) {
  const usedIds = new Map<string, number>();
  return new Marked({
    gfm: true,
    renderer: {
      // In safe mode (chatbot answers) raw HTML is shown as text, never run.
      html(token) {
        return safe ? escapeHtml(token.text) : token.text;
      },
      code(token) {
        const info = (token.lang || "").trim().toLowerCase();
        const src = encodeURIComponent(token.text);
        if (info === "mermaid") {
          return `<div class="mermaid-wrapper not-prose"><div class="block-head"><span class="block-label text-emerald-400">ARCHITECTURE DIAGRAM</span><span class="block-meta">Mermaid</span></div><div class="mermaid-block" data-src="${src}"><pre class="block-code">${escapeHtml(token.text)}</pre></div></div>`;
        }
        if (info === "python run" || info === "python-run" || info === "pyrun") {
          return `<div class="py-runner not-prose" data-src="${src}"><div class="block-head"><span class="block-label text-cyan-400">PYTHON • RUNS IN YOUR BROWSER</span></div><pre class="block-code">${escapeHtml(token.text)}</pre></div>`;
        }
        const lang = info.split(/\s+/)[0] || "code";
        return `<div class="code-block not-prose"><div class="block-head"><span class="block-label text-cyan-400 uppercase">${escapeHtml(lang)}</span><button type="button" class="copy-btn" data-copy="${src}">Copy</button></div><pre class="block-code"><code>${escapeHtml(token.text)}</code></pre></div>`;
      },
      heading(token) {
        const text = this.parser.parseInline(token.tokens);
        const base = slugify(token.text);
        const n = usedIds.get(base) || 0;
        usedIds.set(base, n + 1);
        const id = n ? `${base}-${n}` : base;
        return `<h${token.depth} id="${id}">${text}</h${token.depth}>`;
      },
      image(token) {
        if (safe) return escapeHtml(token.text || "");
        const alt = escapeHtml(token.text || "");
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
        return `<img src="${escapeHtml(token.href)}" alt="${alt}"${title} loading="lazy" />`;
      },
      link(token) {
        const text = this.parser.parseInline(token.tokens);
        if (safe && !/^(https?:\/\/|\/|#|mailto:)/i.test(token.href)) return text;
        const external = /^https?:\/\//.test(token.href);
        return `<a href="${escapeHtml(token.href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
      },
    },
  });
}

/** Markdown -> HTML. Mermaid and runnable Python blocks become placeholders that ArticleBody hydrates. */
export function renderMarkdown(md: string, opts: { safe?: boolean } = {}) {
  return makeMarked(opts.safe).parse(md || "", { async: false }) as string;
}

export function extractHeadings(md: string) {
  const out: { depth: number; text: string; id: string }[] = [];
  const used = new Map<string, number>();
  const stripped = (md || "").replace(/```[\s\S]*?```/g, "");
  for (const line of stripped.split("\n")) {
    const m = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const text = m[2].replace(/[*_`]/g, "").trim();
    const base = slugify(text);
    const n = used.get(base) || 0;
    used.set(base, n + 1);
    out.push({ depth: m[1].length, text, id: n ? `${base}-${n}` : base });
  }
  return out;
}
