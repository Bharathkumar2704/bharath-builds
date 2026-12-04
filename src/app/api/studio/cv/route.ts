import { NextResponse, type NextRequest } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { requireOwner, jsonError } from "@/lib/server/session";
import { readFile, writeFile } from "@/lib/server/storage";
import { aiConfigured, generateText } from "@/lib/server/llm";
import { profile as bundledProfile, type Profile } from "@/lib/profile";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Two steps, both owner-only:
 *  POST ?step=analyze  (file)                → reads the CV, returns a proposed About section (nothing saved)
 *  POST ?step=apply    (file, profile?)      → saves the PDF, the chatbot's CV text, and (if given) the new About section
 */

const PHONE = /\+?\d[\d\s-]{8,}\d/g;

async function readPdf(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "application/pdf") throw new HttpError(400, "Upload a PDF.");
  if (file.size > 4 * 1024 * 1024) throw new HttpError(400, "PDF is over 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocumentProxy(bytes.slice());
  const { text } = await extractText(pdf, { mergePages: true });
  const clean = String(text).replace(PHONE, "[phone removed]").trim();
  if (clean.length < 200) throw new HttpError(400, "Couldn't read text from this PDF. Export it from Word/Docs as a text PDF, not a scanned image.");
  return { form, bytes, text: clean };
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function currentProfile(): Promise<Profile> {
  try {
    const f = await readFile("content/profile.json");
    if (f) return JSON.parse(f.content.toString("utf8"));
  } catch {
    /* fall back to the bundled copy */
  }
  return bundledProfile;
}

const SYSTEM = `You convert a CV into the "About me" data for a personal portfolio website.
Rules:
- Use ONLY facts written in the CV. Never invent employers, dates, numbers, skills or certifications.
- Write in plain, confident English. "about" paragraphs are first person ("I'm a Data Engineer…").
- Keep the CV's own numbers exactly (e.g. "~30%", "20+").
- Return JSON only, no code fences, no commentary.`;

function prompt(cv: string, current: Profile) {
  return `Current site data (for style reference; replace its facts with the CV's):
${JSON.stringify({ title: current.title, headline: current.headline, intro: current.intro, stats: current.stats, skills: current.skills.slice(0, 2) }, null, 1)}

CV text:
<cv>
${cv.slice(0, 20000)}
</cv>

Return this JSON shape:
{
  "name": "full name from the CV",
  "title": "short role line, max 40 chars, e.g. 'Data Engineer · AI Engineering'",
  "location": "city, country from the CV",
  "headline": "one punchy sentence, max 90 chars, what they build",
  "intro": "2 sentences, max 320 chars, years of experience + core stack + what the site covers",
  "about": ["3 short first-person paragraphs: background and stack; what the work centres on; current focus"],
  "stats": [{"value": "4+", "label": "Years in data"}, "exactly 4 items, each value max 6 chars, taken from CV facts"],
  "skills": [{"group": "group name", "items": ["skill"]}, "4-7 groups, from the CV's skills and experience"],
  "experience": [{"role": "", "company": "", "period": "Mon YYYY – Mon YYYY", "points": ["max 5 bullets, each max 200 chars"]}, "all jobs AND degrees, newest first"],
  "certifications": [{"name": "", "issuer": ""}]
}`;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Validates the AI's JSON and merges it into the current profile, keeping links, photos and the open-to-work badge. */
function buildProfile(raw: unknown, current: Profile): Profile {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const experience = arr(p.experience)
    .map((x) => {
      const o = (x || {}) as Record<string, unknown>;
      return {
        role: str(o.role, 120),
        company: str(o.company, 120),
        period: str(o.period, 60),
        points: arr(o.points).map((s) => str(s, 260)).filter(Boolean).slice(0, 6),
      };
    })
    .filter((x) => x.role && x.company)
    .slice(0, 12);
  const skills = arr(p.skills)
    .map((g) => {
      const o = (g || {}) as Record<string, unknown>;
      return { group: str(o.group, 40), items: arr(o.items).map((s) => str(s, 40)).filter(Boolean).slice(0, 12) };
    })
    .filter((g) => g.group && g.items.length)
    .slice(0, 8);
  const stats = arr(p.stats)
    .map((s) => {
      const o = (s || {}) as Record<string, unknown>;
      return { value: str(o.value, 8), label: str(o.label, 30) };
    })
    .filter((s) => s.value && s.label)
    .slice(0, 4);
  const certifications = arr(p.certifications)
    .map((c) => {
      const o = (c || {}) as Record<string, unknown>;
      return { name: str(o.name, 120), issuer: str(o.issuer, 60) };
    })
    .filter((c) => c.name)
    .slice(0, 15);
  const about = arr(p.about).map((s) => str(s, 600)).filter(Boolean).slice(0, 4);

  if (experience.length < 1 || skills.length < 2) throw new Error("The AI couldn't read your experience and skills clearly from this CV.");

  return {
    ...current,
    name: str(p.name, 80) || current.name,
    title: str(p.title, 50) || current.title,
    location: str(p.location, 60) || current.location,
    headline: str(p.headline, 120) || current.headline,
    intro: str(p.intro, 400) || current.intro,
    about: about.length ? about : current.about,
    stats: stats.length === 4 ? stats : current.stats,
    skills,
    experience,
    certifications: certifications.length ? certifications : current.certifications,
  };
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const step = req.nextUrl.searchParams.get("step") || "apply";

  try {
    const { form, bytes, text } = await readPdf(req);
    const current = await currentProfile();

    if (step === "analyze") {
      if (!aiConfigured()) return NextResponse.json({ proposal: null, reason: "No AI key is set, so only the CV file and chatbot text can be updated." });
      try {
        const out = await generateText({ system: SYSTEM, messages: [{ role: "user", content: prompt(text, current) }], maxTokens: 4000, purpose: "write" });
        const json = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
        return NextResponse.json({ proposal: buildProfile(json, current) });
      } catch (e) {
        return NextResponse.json({ proposal: null, reason: `Couldn't build the About section automatically: ${(e as Error).message.slice(0, 200)}` });
      }
    }

    // step === "apply"
    let nextProfile: Profile | null = null;
    const rawProfile = form.get("profile");
    if (typeof rawProfile === "string" && rawProfile) nextProfile = buildProfile(JSON.parse(rawProfile), current);

    await writeFile(`public${current.cv}`, Buffer.from(bytes), "content: update CV PDF [skip deploy]");
    await writeFile(
      "content/about/cv.md",
      Buffer.from(`# CV: ${nextProfile?.name || current.name}\n\n${text}\n`, "utf8"),
      nextProfile ? "content: update CV text [skip deploy]" : "content: update CV"
    );
    if (nextProfile) {
      await writeFile("content/profile.json", Buffer.from(JSON.stringify(nextProfile, null, 2) + "\n", "utf8"), "content: update About section from new CV");
    }
    return NextResponse.json({ ok: true, profileUpdated: Boolean(nextProfile) });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    return jsonError(e);
  }
}
