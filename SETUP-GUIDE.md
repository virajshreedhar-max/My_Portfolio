# Setup & Personalization Guide

## 1. Feature Overview

| Feature | Description |
| --- | --- |
| **Procedural 3D Night Desk** | Built entirely in Three.js primitives (no heavy GLB download) with ACES tone mapping, bloom, vignette, warm lamp light, dust particles, and night skyline window. |
| **Scroll Camera Dolly** | Smoothly dollies from a wide room shot over the desk and straight into the glowing monitor screen. |
| **Interactive Lamp & Ceiling Menu** | Click the 3D lamp or tug the ceiling pull-cord to power down the room, lock scrolling at the desk, and drop down the navigation menu. |
| **6 3D Books + Page-Flip Reader** | Clicking any of the 3 shelf books or 3 stacked desk books slides it out, flies it to the camera, and opens a CSS 3D page-turning reader. |
| **Résumé on 3D Monitor** | View and scroll page 1 of `public/resume.pdf` right inside the 3D monitor on desktop (or a pinch-zoomable full-screen sheet on phones). |
| **Debug Run Mini-Game** | Playable 60fps side-scrolling platformer rendered directly onto the 3D monitor canvas with keyboard & touch-pad controls. |
| **Scroll Sections & Contact Desk** | Digit-rolling metrics, sticky stacked case-study cards with lit pipelines, horizontal pinned projects track, scroll-drawn SVG career roadmap, and a draggable contact desk. |

## 2. Requirements

- **Node.js 20+** and `npm`
- **Python 3.10+** with `pymupdf` (`pip install pymupdf`) when regenerating `public/images/resume-page.png` from `public/resume.pdf`

## 3. Checklist of Content to Collect

Drop raw files in `my-files/` for safekeeping, then update `src/data.ts` and `public/`:

- [ ] Name, role title, city/country, IANA timezone (e.g. `Asia/Kolkata`) & short label (`IST`)
- [ ] Email, LinkedIn URL, GitHub URL
- [ ] 1–2 sentence intro + ~5 core technologies
- [ ] **Exactly 4** headline metrics with numbers
- [ ] **3 case studies** (summary, problem, 3 approach bullets, 2–3 result numbers, stack, 5 diagram steps)
- [ ] Primary experience role (**≤ 5 bullets**) + education entries
- [ ] Side projects + ~4 extra GitHub repos
- [ ] **8 roadmap milestones** (`journey`)
- [ ] **5 skill groups** (`skills`)
- [ ] Square profile photo (`≥ 600×600`) and 1-page résumé PDF

## 4. Editing `src/data.ts` (Limits & Rules)

All personal copy lives in `src/data.ts`. Keep these structural constraints in mind:

- **`metrics`**: Must contain **exact 4 items** (`{ value, label }`). Numeric digits automatically spin on scroll.
- **`caseStudies`**: **3 items** ideal. Each `diagram` array must have **5 steps** with `kind` set to `"in" | "aws" | "ai" | "db" | "out"`.
- **`experience`**: First item is rendered on the Experience page of the Résumé book (**keep to ≤ 5 bullets**). Remaining items appear on Education & Awards.
- **`journey`**: **8 items** mapped evenly along the SVG road. The 8th item can be `"Next"` / open-to-work.
- **`skills`**: **5 groups** recommended.
- **Book pages have a fixed height and never scroll (`overflow: hidden`)** — keep paragraphs and bullet points concise so text is never clipped on smaller screens.

## 5. `public/` Assets Table

| Path | Dimensions / Format | Purpose |
| --- | --- | --- |
| `public/favicon.png` | `128×128` PNG | Browser tab icon |
| `public/og-image.png` | `1200×630` PNG | Social share card (OpenGraph / Twitter) |
| `public/resume.pdf` | PDF (page 1 rendered) | Downloaded by all "Download PDF" buttons |
| `public/images/resume-page.png` | ~`1700×2200` PNG | Rendered onto the 3D monitor & mobile sheet |
| `public/images/profile.png` | Square `≥ 600×600` PNG | Polaroid on Contact Desk & About page in Book Reader |
| `public/images/project-sample.png` | `1280×800` PNG | Project card cover image (leave `image: ""` in `data.ts` to use the built-in animated AI chat mock-up) |

### Rendering `resume-page.png` from `resume.pdf`

Whenever you replace `public/resume.pdf`, run:

```bash
pip install pymupdf
python3 scripts/resume_to_image.py
```

## 6. Changing Colours & Fonts

- Open `src/index.css` and edit `:root` custom properties (`--bg`, `--warm`, `--cool`, `--mint`, `--surface`).
- Google Fonts are loaded in `index.html` (`Bricolage Grotesque`, `Inter`, `Instrument Serif`, `JetBrains Mono`, `Caveat`). Update both the `<link>` tag in `index.html` and `--font-*` variables in `src/index.css`.
- Book cover colours live in `bookCovers` inside `src/data.ts`.

## 7. Publishing

### Vercel
1. Run `npx vercel login`
2. Deploy with `npx vercel --prod`
3. Copy your production URL into `site.url` inside `src/data.ts` (used for OpenGraph meta tags and the book's back cover) and run `npx vercel --prod` once more.

### Netlify
1. Run `npm run build`
2. Drag and drop the generated `dist/` folder into Netlify Drop (or connect your GitHub repository with build command `npm run build` and publish directory `dist`).

## 8. Pre-Publish Checklist

- [ ] `npm run lint` and `npm run build` succeed with zero errors
- [ ] No sample/placeholder strings (`Your Name`, `Example`, `you@example.com`) remain
- [ ] `public/resume.pdf` and `public/images/resume-page.png` match
- [ ] All 7 books open and no text overflows fixed-height pages
- [ ] Tested at both `1440×900` (desktop) and `390×844` (phone)

## 9. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Monitor shows old résumé | Re-run `python3 scripts/resume_to_image.py` and hard-refresh the browser. |
| Book page text cuts off at bottom | Shorten `about.paragraphs`, `caseStudies.approach`, or `experience[0].points` in `src/data.ts`. |
| Signature looks like a fallback font | Ensure `Caveat` loads in `index.html` and isn't blocked offline. |
| OG social preview image broken | Set `site.url` in `src/data.ts` to your full `https://...` production domain (no trailing slash) and rebuild. |
