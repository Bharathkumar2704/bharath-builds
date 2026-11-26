import { NextResponse, type NextRequest } from "next/server";
import { requireOwner, jsonError } from "@/lib/server/session";
import { writeFile, deleteFile, storageMode } from "@/lib/server/storage";
import { entryPath, type Entry } from "@/lib/types";
import { SLUG_RE, toMarkdownFile, today } from "@/lib/util";

/**
 * Saves an entry as content/<type>s/<slug>.md.
 * Published entries trigger a Vercel redeploy; drafts are committed with [skip deploy].
 */
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const e = body.entry as Entry;
    const original = body.original as { type?: string; slug?: string } | undefined;

    if (e?.type !== "blog" && e?.type !== "project") return NextResponse.json({ error: "Pick Blog or Project." }, { status: 400 });
    if (!e.title?.trim()) return NextResponse.json({ error: "Add a title." }, { status: 400 });
    if (!SLUG_RE.test(e.slug || "")) return NextResponse.json({ error: "Slug can only use a-z, 0-9 and hyphens." }, { status: 400 });
    if (!e.content?.trim()) return NextResponse.json({ error: "Write some content first." }, { status: 400 });

    const entry: Entry = {
      ...e,
      title: e.title.trim(),
      summary: (e.summary || "").trim(),
      tags: (e.tags || []).map((t) => String(t).trim()).filter(Boolean).slice(0, 12),
      date: /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") ? e.date : today(),
      published: Boolean(e.published),
    };
    const filePath = entryPath(entry.type, entry.slug);
    const verb = entry.published ? "publish" : "save draft";
    const skip = entry.published ? "" : " [skip deploy]";
    const result = await writeFile(filePath, Buffer.from(toMarkdownFile(entry), "utf8"), `content: ${verb} ${entry.type} "${entry.title}"${skip}`);

    // Renamed slug or switched type: remove the old file.
    if (original?.slug && original.type && (original.slug !== entry.slug || original.type !== entry.type) && SLUG_RE.test(original.slug)) {
      await deleteFile(entryPath(original.type as Entry["type"], original.slug), `content: remove old path for "${entry.title}"${skip}`).catch(() => {});
    }

    return NextResponse.json({ ok: true, path: filePath, commitUrl: result.commitUrl, mode: storageMode() });
  } catch (e) {
    return jsonError(e);
  }
}
