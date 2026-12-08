# Deploy Guide — Viraj Hegde · Night Desk Portfolio

A Vite + React 19 + Three.js single-page site. Everything below works from this
zip as-is — no local setup needed beyond Node 20+ if you want to build locally.

---

## 1. Fastest path: GitHub Pages (already wired)

This repo ships with `.github/workflows/deploy.yml`, so publishing is push-and-forget.

```bash
git init
git add .
git commit -m "Night Desk portfolio"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

Then in the repo:

1. **Settings → Pages → Build and deployment → Source: “GitHub Actions”**
2. Wait ~2 minutes. The workflow installs, builds, and publishes.
3. Live at **`https://<your-username>.github.io/<repo-name>/`**

The workflow already sets `VITE_BASE=/<repo-name>/`, so assets load correctly from
the subpath. If you later move to a custom domain (or a repo named
`<your-username>.github.io`), remove the `VITE_BASE` env line from the workflow —
`vite.config.ts` falls back to `/`.

> SEO note: if the final URL differs from
> `https://virajshreedhar-max.github.io/My_Portfolio`, update `site.url` in
> `src/data.ts` so the Open Graph/Twitter preview image resolves.

---

## 2. Vercel (root domain, zero config)

`vercel.json` is included (`legacy-peer-deps` install + `dist` output).

**Dashboard:** New Project → import the repo → Deploy. Vercel auto-detects Vite.

**CLI:**

```bash
npm i -g vercel
vercel --prod
```

Because Vercel serves from the domain root, do **not** set `VITE_BASE`.

---

## 3. Netlify

- Build command: `npm run build`
- Publish directory: `dist`
- Environment: add `NPM_FLAGS=--legacy-peer-deps` (or rely on the included `.npmrc`)

Then `npx netlify deploy --prod` or drag the `dist/` folder into the Netlify UI.

---

## 4. Any plain host (cPanel / Hostinger / S3 / nginx)

```bash
npm ci --legacy-peer-deps
npm run build
```

Upload the contents of `dist/` (not the folder itself) to your web root.
It is a single-page app, so point unknown routes at `index.html`.

---

## Local development

```bash
npm ci --legacy-peer-deps   # or: npm install
npm run dev                 # http://localhost:5173
npm run build               # production build → dist/
npm run preview             # serve the build locally
npm run lint                # eslint
```

Node 20 LTS is recommended (Vite 6 / React 19).

---

## What's inside

| Path | Purpose |
| --- | --- |
| `src/data.ts` | **Single source of truth** — name, links, résumé path, case studies, projects, skills, copy |
| `src/derived.ts` | Derived strings + BASE_URL-aware public asset URLs |
| `src/App.tsx` | Page composition, scroll choreography, transitions |
| `src/scene/DeskScene.tsx` | React Three Fiber night desk (lamp, monitor, books) + frame governor |
| `src/scene/platformGame.ts` | “Debug Run” mini-game on the monitor |
| `src/components/PortfolioChat.tsx` | Movable “Ask V” assistant |
| `src/components/ContactDesk.tsx` | Draggable desk: résumé book, polaroid, card, LinkedIn/GitHub |
| `src/components/ResumeBook.tsx` | 3D page-flip résumé book |
| `src/components/Roadmap.tsx` | Career timeline |
| `public/` | `resume-v2.pdf`, `favicon.png`, `og-image.png`, `images/*` |
| `.github/workflows/deploy.yml` | GitHub Pages CI |
| `vercel.json`, `.npmrc` | Hosting + dependency-resolution config |

## Post-deploy checklist

- [ ] Home loads, lamp toggles, monitor runs the mini-game
- [ ] “Ask V” opens, replies, and drags (both desktop and phone)
- [ ] Résumé opens and downloads (`/resume-v2.pdf`)
- [ ] Contact desk: LinkedIn + GitHub links open in a new tab
- [ ] Share the live URL in WhatsApp/LinkedIn — the OG card should show the photo
