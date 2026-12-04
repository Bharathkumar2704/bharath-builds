import { NextResponse, type NextRequest } from "next/server";
import { requireOwner, jsonError } from "@/lib/server/session";
import { aiConfigured, generateText, streamText, toStream } from "@/lib/server/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You are the writing assistant inside Bharathkumar Ayyadurai's Writer Studio. His blog covers data analysis, data engineering, system design, AWS solutions architecture and AI engineering, and showcases his portfolio projects.

How to write:
- Plain, direct English for working engineers. Explain the why, then the how. Short paragraphs, concrete examples.
- Output GitHub-flavoured Markdown only. Use ## and ### headings, lists, tables and fenced code blocks.
- Architecture diagrams: a fenced \`\`\`mermaid block (flowchart LR or TD). Keep node labels short; quote labels that contain punctuation.
- Python examples that readers should run in the browser: use the fence \`\`\`python run. Only use the standard library, pandas, numpy, matplotlib or scikit-learn, and small inline sample data (no files, no network, no AWS calls).
- Other code (PySpark, SQL, boto3, Terraform, YAML) goes in normal fenced blocks with the right language.

Honesty rules (important):
- Never invent personal experience, employers, client names, benchmark numbers, cost savings or results. Where a real number or story from Bharath belongs, write a placeholder like [TODO: add your measured latency].
- If something depends on current AWS pricing or limits, say it should be checked against the AWS docs.

Return only the requested content: no preamble like "Here is", no closing remarks.`;

type Action = "outline" | "draft_post" | "draft_section" | "rewrite" | "meta" | "diagram" | "code" | "custom";

const REWRITE: Record<string, string> = {
  improve: "Improve clarity and flow. Keep the meaning, technical accuracy and Markdown structure.",
  expand: "Expand with more explanation, a concrete example and why it matters. Keep the same voice.",
  simplify: "Rewrite so a beginner can follow. Define jargon in passing. Keep it accurate.",
  shorten: "Cut it to roughly half the length without losing the key points.",
  fix: "Fix grammar, spelling and punctuation only. Change nothing else.",
};

function clip(s: unknown, n: number) {
  const t = String(s ?? "");
  return t.length > n ? t.slice(0, n) + "\n…[truncated]" : t;
}

function buildPrompt(action: Action, b: Record<string, unknown>) {
  const meta = `Post title: ${b.title || "(untitled)"}\nType: ${b.type || "blog"}\nCategory: ${b.category || "-"}`;
  const doc = b.content ? `\n\nCurrent draft:\n<draft>\n${clip(b.content, 24000)}\n</draft>` : "";
  switch (action) {
    case "outline":
      return `${meta}\n\nCreate a detailed outline for a blog post about: ${b.topic || b.title}\n${b.notes ? `Author notes: ${b.notes}\n` : ""}\nUse ## headings for sections with 2-4 bullets each describing what to cover. Mark where a Mermaid diagram or a runnable Python example would help.`;
    case "draft_post":
      return `${meta}\n\nWrite the full blog post about: ${b.topic || b.title}\n${b.notes ? `Author notes: ${b.notes}\n` : ""}${doc}\n\nIf the draft contains an outline, follow it. Start with a short intro (no H1, the title is shown separately). Include at least one Mermaid diagram where architecture or flow is discussed, and a \`\`\`python run example where data analysis is involved. End with a short "Key takeaways" list.`;
    case "draft_section":
      return `${meta}${doc}\n\nWrite the section "${b.heading}" for this post. Start with "## ${b.heading}". Match the draft's voice and don't repeat what other sections already cover.`;
    case "rewrite":
      return `${meta}${doc}\n\n${REWRITE[String(b.mode)] || REWRITE.improve}\n\nRewrite only this passage and return only the rewritten passage:\n<passage>\n${clip(b.selection, 12000)}\n</passage>`;
    case "diagram":
      return `${meta}\n\nCreate a Mermaid diagram for: ${b.description}\nReturn only one \`\`\`mermaid fenced block. Use flowchart LR unless another type fits better. Max ~12 nodes. Use subgraphs for layers (e.g. Ingest / Store / Transform / Serve) when helpful.`;
    case "code":
      return `${meta}${doc}\n\nWrite a ${b.language || "python"} example for: ${b.description}\n${
        (b.language || "python") === "python"
          ? "Use the ```python run fence so readers can run it in the browser. Build small sample data inline. Print results clearly."
          : "Use a normal fenced block with the right language tag."
      }\nAdd one or two sentences before the code explaining what it shows. Return Markdown.`;
    case "custom":
      return `${meta}${doc}${b.selection ? `\n\nSelected passage:\n<passage>\n${clip(b.selection, 12000)}\n</passage>` : ""}\n\nInstruction: ${b.instruction}`;
    default:
      return "";
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  if (!aiConfigured()) {
    return NextResponse.json({ error: "Add a free GEMINI_API_KEY or GROQ_API_KEY in Vercel to use Help me write." }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = body.action as Action;

  // Summary, tags and SEO come back as JSON in one non-streaming call.
  if (action === "meta") {
    try {
      const text = await generateText({
        system: SYSTEM,
        maxTokens: 800,
        purpose: "write",
        messages: [
          {
            role: "user",
            content: `Title: ${body.title}\nCategory: ${body.category}\n\n<draft>\n${clip(body.content, 24000)}\n</draft>\n\nReturn JSON only, no code fence: {"summary": "1-2 sentence card summary, max 220 chars", "tags": ["4-6 short tech tags, e.g. AWS Glue, PySpark"], "seo": "meta description, max 155 chars", "title": "a sharper title suggestion"}`,
          },
        ],
      });
      const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      return NextResponse.json(json);
    } catch (e) {
      return jsonError(e);
    }
  }

  const prompt = buildPrompt(action, body);
  if (!prompt) return NextResponse.json({ error: "Unknown action." }, { status: 400 });

  try {
    const gen = streamText({
      system: SYSTEM,
      maxTokens: action === "draft_post" ? 6000 : 2500,
      purpose: "write",
      messages: [{ role: "user", content: prompt }],
      signal: req.signal,
    });
    const readable = toStream(gen, (err) => `[AI unavailable: ${err.message.slice(0, 300)}]`);
    return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (e) {
    return jsonError(e);
  }
}
