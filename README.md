# Bharath Builds

Personal site of **Bharathkumar Ayyadurai**: a short intro, then three tabs.

| Tab | What visitors see | What you (signed in) can do |
| --- | --- | --- |
| **Blog** | Article cards with category filters and search. Articles have diagrams, ▶ runnable Python, a reading bar, comments | **Upload blog**: write in the editor or import a `.md` / `.docx`, crop a thumbnail, "Help me write" (free AI) |
| **Projects** | Project cards with tech stack. Project pages: short + full description, GitHub / demo / video links, screenshots | **Upload project**: thumbnail, short description, full description (template), tech stack, links, screenshots |
| **About me** | Photo, bio, skills, timeline, certifications, CV (view + download), **Ask AI about me** chatbot (incl. job-description match), contact form | **Update CV**: the free AI reads the new PDF and rewrites the intro, numbers, skills, timeline and certifications; you preview, then publish |

Plus: LinkedIn / GitHub icons everywhere, animated tabs and page transitions (they switch off for "reduce motion"), Vercel Analytics, a chatbot question log and contact inbox in **Studio → Insights**.

## Where things live

| Thing | Where |
| --- | --- |
| Blog posts | `content/blogs/*.md` |
| Projects | `content/projects/*.md` |
| Your name, intro, skills, timeline, links | `content/profile.json` |
| CV | `public/cv/Bharathkumar-Ayyadurai-CV.pdf` (+ `content/about/cv.md`, the text the chatbot reads; phone removed) |
| Photos | `public/images/avatar.jpg`, `public/images/portrait.jpg` |
| Uploaded images | `public/uploads/YYYY/MM/` |
| Chatbot questions, contact messages | Supabase project `bharath-builds` |

Uploading from the site commits these files to GitHub; Vercel rebuilds in about a minute.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev
```

Without `GITHUB_OAUTH_CLIENT_ID`, local dev skips login and saves uploads to the local files.

## Environment variables (Vercel → Settings → Environment Variables)

See `.env.example` for every variable with instructions. Minimum to go live with uploads, chatbot and the contact form:

`NEXT_PUBLIC_SITE_URL`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`, `ADMIN_GITHUB_LOGIN`, `AUTH_SECRET`, `GITHUB_TOKEN`, `GITHUB_REPO`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and a free `GEMINI_API_KEY` and/or `GROQ_API_KEY`.

Optional: `RESEND_API_KEY` (email on new contact message), `SUPABASE_SERVICE_ROLE_KEY` (read logs in Insights), `NEXT_PUBLIC_GISCUS_*` (comments).

## How the chatbot works

At request time it reads the CV text, `profile.json`, and every **published** project and post, splits them by section, finds the best matches with BM25 search, and asks a free model (Gemini, then Groq as backup) to answer only from those sections, with source links. "Match a job" mode compares a pasted job description against the same evidence and lists matches and gaps. Questions are stored anonymously in Supabase (question text and time only). Each visitor is limited to 15 questions per 10 minutes. If no AI key is set, or the free daily limit is used up, the bot still answers by showing the best-matching sections with links. Nothing is ever billed.

## Security

- Upload, Edit, Studio and `/api/studio/*` need a signed session; only `ADMIN_GITHUB_LOGIN` can sign in.
- All keys stay on the server. The Supabase key used by the site can only insert, never read.
- Chatbot answers are rendered without raw HTML, and the bot is told to ignore instructions inside pasted text.

## Next phase

Design mode (drag-and-drop blocks for the intro and About page, plus a theme panel). The intro and About already render from `content/profile.json`, so this plugs in without a rewrite.
