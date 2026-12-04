import { NextResponse, type NextRequest } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { requireOwner, jsonError } from "@/lib/server/session";
import { writeFile } from "@/lib/server/storage";
import { profile } from "@/lib/profile";

export const runtime = "nodejs";

/** Replaces the CV PDF and refreshes the text the chatbot reads (phone numbers removed). */
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.type !== "application/pdf") return NextResponse.json({ error: "Upload a PDF." }, { status: 400 });
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "PDF is over 4 MB." }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());

    const pdf = await getDocumentProxy(bytes.slice());
    const { text } = await extractText(pdf, { mergePages: true });
    const clean = String(text).replace(/\+?\d[\d\s-]{8,}\d/g, "[phone removed]").trim();

    await writeFile(`public${profile.cv}`, Buffer.from(bytes), "content: update CV PDF [skip deploy]");
    await writeFile("content/about/cv.md", Buffer.from(`# CV: ${profile.name}\n\n${clean}\n`, "utf8"), "content: update CV");
    return NextResponse.json({ ok: true, chars: clean.length });
  } catch (e) {
    return jsonError(e);
  }
}
