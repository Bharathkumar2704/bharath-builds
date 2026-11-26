import { NextResponse, type NextRequest } from "next/server";
import { requireOwner, jsonError } from "@/lib/server/session";
import { writeFile } from "@/lib/server/storage";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB request bodies
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg" };

/** Saves an image to public/uploads/YYYY/MM/ and returns its public URL. */
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
    const ext = TYPES[file.type];
    if (!ext) return NextResponse.json({ error: "Use a PNG, JPG, WebP, GIF or SVG image." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is over 4 MB. Compress it and try again." }, { status: 400 });

    const now = new Date();
    const base = (file.name || "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "image";
    const rel = `uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${Date.now().toString(36)}-${base}.${ext}`;
    // Committed with [skip deploy]: the image goes live with the next published post.
    await writeFile(`public/${rel}`, Buffer.from(await file.arrayBuffer()), `content: upload image ${rel} [skip deploy]`);
    return NextResponse.json({ url: `/${rel}` });
  } catch (e) {
    return jsonError(e);
  }
}
