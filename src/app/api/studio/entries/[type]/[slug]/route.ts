import { NextResponse, type NextRequest } from "next/server";
import { requireOwner, jsonError } from "@/lib/server/session";
import { readFile, deleteFile } from "@/lib/server/storage";
import { parseEntry } from "@/lib/content";
import { entryPath, type EntryType } from "@/lib/types";
import { SLUG_RE } from "@/lib/util";

type Ctx = { params: Promise<{ type: string; slug: string }> };

async function resolve(ctx: Ctx) {
  const { type, slug } = await ctx.params;
  if ((type !== "blog" && type !== "project") || !SLUG_RE.test(slug)) return null;
  return { type: type as EntryType, slug };
}

export async function GET(req: NextRequest, ctx: Ctx) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const p = await resolve(ctx);
  if (!p) return NextResponse.json({ error: "Bad path" }, { status: 400 });
  try {
    const file = await readFile(entryPath(p.type, p.slug));
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ entry: parseEntry(file.content.toString("utf8"), p.type, p.slug) });
  } catch (e) {
    return jsonError(e);
  }
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const p = await resolve(ctx);
  if (!p) return NextResponse.json({ error: "Bad path" }, { status: 400 });
  try {
    await deleteFile(entryPath(p.type, p.slug), `content: delete ${p.type} "${p.slug}"`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}
