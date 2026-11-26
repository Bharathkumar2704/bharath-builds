import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * Where the Studio reads and writes content.
 * - "github": commits to GITHUB_REPO with GITHUB_TOKEN (production on Vercel).
 * - "local":  writes to this folder's files (local `npm run dev` without a token).
 */
export type StorageMode = "github" | "local" | "none";

export interface StoredFile {
  path: string;
  content: Buffer;
  sha?: string;
}

export function storageMode(): StorageMode {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPO) return "github";
  if (process.env.NODE_ENV === "development") return "local";
  return "none";
}

const branch = () => process.env.GITHUB_BRANCH || "main";

async function gh(apiPath: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPO}${apiPath}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  return res;
}

async function ghError(res: Response, what: string) {
  const body = await res.json().catch(() => ({}));
  return new Error(`GitHub ${what} failed (${res.status}): ${body.message || res.statusText}`);
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

export async function listFiles(dir: string): Promise<string[]> {
  const mode = storageMode();
  if (mode === "github") {
    const res = await gh(`/contents/${encodePath(dir)}?ref=${branch()}`);
    if (res.status === 404) return [];
    if (!res.ok) throw await ghError(res, "list");
    const items = (await res.json()) as { type: string; path: string }[];
    return items.filter((i) => i.type === "file").map((i) => i.path);
  }
  if (mode === "local") {
    const abs = path.join(process.cwd(), dir);
    const names = await fs.readdir(abs).catch(() => [] as string[]);
    return names.map((n) => `${dir}/${n}`);
  }
  throw new Error("Storage isn't configured. Set GITHUB_TOKEN and GITHUB_REPO.");
}

export async function readFile(filePath: string): Promise<StoredFile | null> {
  const mode = storageMode();
  if (mode === "github") {
    const res = await gh(`/contents/${encodePath(filePath)}?ref=${branch()}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await ghError(res, "read");
    const json = await res.json();
    return { path: filePath, content: Buffer.from(json.content || "", "base64"), sha: json.sha };
  }
  if (mode === "local") {
    try {
      return { path: filePath, content: await fs.readFile(path.join(process.cwd(), filePath)) };
    } catch {
      return null;
    }
  }
  throw new Error("Storage isn't configured. Set GITHUB_TOKEN and GITHUB_REPO.");
}

export async function writeFile(filePath: string, content: Buffer, message: string) {
  const mode = storageMode();
  if (mode === "github") {
    const existing = await readFile(filePath);
    const res = await gh(`/contents/${encodePath(filePath)}`, {
      method: "PUT",
      body: JSON.stringify({
        message,
        content: content.toString("base64"),
        branch: branch(),
        ...(existing?.sha ? { sha: existing.sha } : {}),
      }),
    });
    if (!res.ok) throw await ghError(res, "commit");
    const json = await res.json();
    return { commitUrl: json.commit?.html_url as string | undefined };
  }
  if (mode === "local") {
    const abs = path.join(process.cwd(), filePath);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, content);
    return { commitUrl: undefined };
  }
  throw new Error("Storage isn't configured. Set GITHUB_TOKEN and GITHUB_REPO.");
}

export async function deleteFile(filePath: string, message: string) {
  const mode = storageMode();
  if (mode === "github") {
    const existing = await readFile(filePath);
    if (!existing) return;
    const res = await gh(`/contents/${encodePath(filePath)}`, {
      method: "DELETE",
      body: JSON.stringify({ message, sha: existing.sha, branch: branch() }),
    });
    if (!res.ok) throw await ghError(res, "delete");
    return;
  }
  if (mode === "local") {
    await fs.rm(path.join(process.cwd(), filePath), { force: true });
    return;
  }
  throw new Error("Storage isn't configured. Set GITHUB_TOKEN and GITHUB_REPO.");
}
