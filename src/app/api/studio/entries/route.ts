import { NextResponse, type NextRequest } from "next/server";
import { requireOwner, jsonError } from "@/lib/server/session";
import { listFiles, readFile } from "@/lib/server/storage";
import { parseEntry } from "@/lib/content";
import type { EntryType } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Lists every entry in the repo (drafts included) so the Studio can open them. */
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const dirs: [EntryType, string][] = [["blog", "content/blogs"], ["project", "content/projects"]];
    const lists = await Promise.all(
      dirs.map(async ([type, dir]) => {
        const files = (await listFiles(dir)).filter((f) => f.endsWith(".md"));
        return Promise.all(
          files.map(async (f) => {
            const file = await readFile(f);
            if (!file) return null;
            const slug = f.split("/").pop()!.replace(/\.md$/, "");
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { content, ...meta } = parseEntry(file.content.toString("utf8"), type, slug);
            return meta;
          })
        );
      })
    );
    const items = lists.flat().filter(Boolean).sort((a, b) => b!.date.localeCompare(a!.date));
    return NextResponse.json({ items });
  } catch (e) {
    return jsonError(e);
  }
}
