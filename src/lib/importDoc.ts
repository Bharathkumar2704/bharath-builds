"use client";
// Import a .md or .docx file into the editor. Images inside Word files are uploaded.

export interface Imported {
  content: string;
  meta: Record<string, string | string[] | boolean>;
}

function parseFrontmatter(raw: string): Imported {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!m) return { content: raw, meta: {} };
  const meta: Imported["meta"] = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, k, v] = kv;
    try {
      meta[k] = JSON.parse(v);
    } catch {
      if (/^\[.*\]$/.test(v)) meta[k] = v.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      else meta[k] = v.replace(/^["']|["']$/g, "");
    }
  }
  return { content: raw.slice(m[0].length), meta };
}

export async function importFile(file: File, uploadImage: (f: File) => Promise<string>): Promise<Imported> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".md") || name.endsWith(".markdown") || name.endsWith(".txt")) {
    return parseFrontmatter(await file.text());
  }
  if (name.endsWith(".docx")) {
    const [{ default: mammoth }, { default: TurndownService }] = await Promise.all([import("mammoth"), import("turndown")]);
    let n = 0;
    const result = await mammoth.convertToHtml(
      { arrayBuffer: await file.arrayBuffer() },
      {
        styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => p:fresh"],
        convertImage: mammoth.images.imgElement(async (image) => {
          const b64 = await image.read("base64");
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const ext = (image.contentType.split("/")[1] || "png").replace("jpeg", "jpg");
          const url = await uploadImage(new File([bytes], `${file.name.replace(/\.docx$/i, "")}-${++n}.${ext}`, { type: image.contentType }));
          return { src: url };
        }),
      }
    );
    const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
    let md = td.turndown(result.value);
    // A leading H1 (Word "Title" or "Heading 1") becomes the post title; the page shows it separately.
    const meta: Imported["meta"] = {};
    const first = /^#\s+(.+)\n/.exec(md.trimStart() + "\n");
    if (first) {
      meta.title = first[1].trim();
      md = md.trimStart().slice(first[0].length).trim();
    }
    // Sections start at H2 on this site.
    if (/^#\s/m.test(md)) md = md.replace(/^(#{1,5})\s/gm, "#$1 ");
    return { content: md, meta };
  }
  throw new Error("Use a .md or .docx file.");
}
