# Bharath Builds

My blog and portfolio. **GitHub** stores the content and **Vercel** hosts the site. A private **Writer Studio** at `/studio` lets me write posts with Claude, upload images and publish straight to GitHub.

```
Me (signed in) → /studio → Publish → commit to GitHub → Vercel rebuilds (~1 min) → live
```

## What's inside

| Part | Where | What it does |
| --- | --- | --- |
| Public site | `src/app/(site)` | Home, Blog (by category), Projects, About, sitemap |
| Content | `content/blogs/*.md`, `content/projects/*.md` | One Markdown file per post. Only `published: true` goes live |
| Diagrams | ` ```mermaid ` blocks | Rendered as architecture diagrams |
| Runnable Python | ` ```python run ` blocks | Readers edit and run code in the browser (Pyodide). pandas, numpy and matplotlib work |
| Writer Studio | `/studio` | Split-pane editor, live preview, image upload (paste/drop), drafts, publish, delete |
| AI writer | Studio → AI writer tab | Claude: outline, full draft, section, rewrite selection, summary + tags, Mermaid diagram, code example |
| Login | GitHub OAuth | Only `ADMIN_GITHUB_LOGIN` can open the Studio |

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without any environment variables, `/studio` opens without login and saves to the files in this folder. That's handy for trying things out. Add `ANTHROPIC_API_KEY` to `.env.local` to try the AI writer locally.

## Go live (one-time setup, ~15 minutes)

### 1. Push to GitHub

Create an empty repo (for example `bharath-builds`), then:

```bash
git init && git add -A && git commit -m "Initial site"
git branch -M main
git remote add origin https://github.com/Bharathkumar2704/bharath-builds.git
git push -u origin main
```

### 2. Import into Vercel

vercel.com → **Add New → Project** → pick the repo → **Deploy**. The defaults are fine. Note your URL, for example `https://bharath-builds.vercel.app`.

### 3. Create three credentials

**a. GitHub OAuth app (for Studio login).** GitHub → Settings → Developer settings → OAuth Apps → New:
- Homepage URL: `https://bharath-builds.vercel.app`
- Callback URL: `https://bharath-builds.vercel.app/api/auth/callback`

Copy the Client ID and generate a Client Secret.

**b. GitHub token (for publishing).** GitHub → Settings → Developer settings → Fine-grained tokens → Generate:
- Repository access: **only** `bharath-builds`
- Permissions → Contents: **Read and write**

**c. Anthropic API key (for the AI writer).** console.anthropic.com → API Keys.

### 4. Add environment variables in Vercel

Project → Settings → Environment Variables (see `.env.example`):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://bharath-builds.vercel.app` |
| `GITHUB_OAUTH_CLIENT_ID` | from 3a |
| `GITHUB_OAUTH_CLIENT_SECRET` | from 3a |
| `ADMIN_GITHUB_LOGIN` | `Bharathkumar2704` |
| `AUTH_SECRET` | output of `openssl rand -base64 32` |
| `GITHUB_TOKEN` | from 3b |
| `GITHUB_REPO` | `Bharathkumar2704/bharath-builds` |
| `GITHUB_BRANCH` | `main` |
| `ANTHROPIC_API_KEY` | from 3c |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` (optional) |

Then **Deployments → Redeploy**. Open `/studio`, sign in with GitHub, and write.

## How publishing works

- **Publish** commits `content/<type>s/<slug>.md` to GitHub. Vercel rebuilds and the post is live in about a minute.
- **Save draft** commits with `published: false` and `[skip deploy]` in the message. `vercel.json` tells Vercel to skip those builds, and drafts never appear on the public site.
- **Images** go to `public/uploads/YYYY/MM/` (also `[skip deploy]`). They go live with the next published post, and the Studio preview shows them immediately. Max 4 MB each.
- Autosave keeps an in-browser copy of your current draft, so a closed tab doesn't lose work.
- You can also edit the Markdown files directly in GitHub or VS Code. The site rebuilds the same way.

## Writing tips

````markdown
```mermaid
flowchart LR
    A[Sources] --> B[Ingest] --> C[(S3)]
```

```python run
import pandas as pd
df = pd.DataFrame({"region": ["South", "North"], "sales": [120, 80]})
print(df)
```
````

The AI writer never invents your numbers or experience. It leaves `[TODO: …]` markers where your real results belong, so search for `TODO` before publishing.

## Edit the site

- Name, links, tagline: `src/lib/site.ts`
- About page: `src/app/(site)/about/page.tsx`
- Blog categories and project statuses: `src/lib/types.ts`
- Colours and article styling: `tailwind.config.ts`, `src/app/globals.css`

## Security notes

- The Studio and `/api/studio/*` require a signed session cookie, checked in middleware and again in every API route.
- Only the GitHub account in `ADMIN_GITHUB_LOGIN` can sign in.
- All tokens and keys stay on the server, never in the browser.
- The GitHub token is limited to this one repo and its contents.

## Next phases

- **Playground:** a JupyterLite notebook page where readers can upload a CSV or image.
- **Ask Bharath AI:** a chatbot that answers from published posts (RAG, with pgvector or Upstash Vector and Claude), with source links.
