import { NextResponse, type NextRequest } from "next/server";
import { requireOwner } from "@/lib/server/session";
import { storageMode } from "@/lib/server/storage";
import { devBypass } from "@/lib/auth";
import { aiConfigured, providerNames } from "@/lib/server/llm";

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  return NextResponse.json({
    storage: storageMode(),
    repo: process.env.GITHUB_REPO || null,
    branch: process.env.GITHUB_BRANCH || "main",
    ai: aiConfigured(),
    model: providerNames().join(" → ") || "none",
    devBypass: devBypass(),
  });
}
