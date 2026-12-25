# HCSA Interactive

Scroll-driven WebGL teardown of the **Human-Centric Space Architecture** (HCSA)
habitat. The 3D model is the storyteller — as the user scrolls, the habitat
physically deconstructs and reassembles, proving the design is a rigorously
engineered machine, not just a render.

**Live site:** https://hcsa-cinematic-site.vercel.app/

---

## Stack

- **Build:** Vite 5 + TypeScript
- **UI:** React 19
- **3D:** Three.js + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing`
- **Scroll choreography:** GSAP ScrollTrigger (source of truth — no Framer Motion, no Theatre.js)
- **Smooth scroll:** Lenis
- **Styling:** Tailwind CSS v4
- **Content:** MDX for chapter copy, TypeScript for numerics

---

## Getting started

Requires **Node 20+** and **pnpm 9+**.

```bash
pnpm install
pnpm dev          # starts Vite on http://localhost:5173
pnpm build        # production build → dist/
pnpm preview      # serve the production build locally
pnpm typecheck    # tsc --noEmit
```

---

## Project layout

```
src/
  App.tsx                      root component
  main.tsx                     Vite entry
  index.css                    Tailwind + globals
  experience/
    Experience.tsx             wires Scene + Overlay + ScrollProgress
    Scene.tsx                  R3F <Canvas>, loads GLB
    PhaseController.tsx        reads phase_metadata.json, drives tweens
    ScrollProgress.tsx         ScrollTrigger wiring
    sceneRegistry.ts           named mesh lookup table
  chapters/
    HeroChapter.tsx            part 1 (title + intro)
    ChapterStub.tsx            corner layout for parts 2–9
  overlay/
    Overlay.tsx                HTML overlay above the canvas (#film + sections)
    PhaseRail.tsx              right-side chapter indicator
  sections/                    reading sections after the 3D film
    AboutSection.tsx           plain-language project summary
    GallerySection.tsx         all project images, tabs + full-screen viewer
    SponsorSection.tsx         what support pays for, what sponsors get, contact
    TeamSection.tsx            team roster from content/data/team.ts
  lib/
    cameras.ts                 zod schema + loader for cameras.json
    phases.ts                  zod schema + loader for phase_metadata.json
content/
  chapters/                    MDX copy per phase
  data/                        team.ts, gallery.ts, sponsors.ts (edit copy here)
  numerics.ts                  canonical numeric citations
src/
  3d/                          bundled at build time — zod-validated on import
    cameras.json               9 phase cameras
    phase_metadata.json        per-phase opacity / translation / emissive
public/
  3d/
    HCSA_MAIN.glb              habitat geometry (~2.3 MB, Draco-compressed)
    manifest.json              hash + size for drift detection
  assets/                      renders, blueprints, concept images (originals)
    web/                       WebP copies used by the gallery (generated)
  draco/                       self-hosted Draco decoder for the GLB
  hdri/                        self-hosted lighting map (no CDN dependency)
  fallback/                    reduced-motion poster stills + 9s MP4
scripts/
  sync-geometry.ts             pulls updated GLB + JSONs from the
                               blender-automation repo
  optimize-images.py           rebuilds public/assets/web/ from the originals
                               (pip install pillow; python scripts/optimize-images.py)
```

---

## The nine-phase scroll timeline

| # | Phase | Scroll % | Section id |
|---|---|---|---|
| 1 | Intro | 0–10 | `#hero` |
| 2 | The Station | 10–20 | `#habitat` |
| 3 | How It Gets Built | 20–35 | `#assembly` |
| 4 | Inside | 35–50 | `#interior` |
| 5 | The Window Panel | 50–65 | `#panel` |
| 6 | Gardens | 65–75 | `#bio` |
| 7 | Heat and Water | 75–85 | `#thermal` |
| 8 | Testing | 85–92 | `#validate` |
| 9 | Get Involved | 92–100 | `#contact` |

The scroll percentages are measured over the `#film` wrapper only. After the
film come the reading sections: `#about`, `#work` (gallery), `#sponsor` and
`#team`. They have a solid background and do not move the 3D timeline.

### Adding new work to the gallery

1. Drop the original image into `public/assets/images/` (or `blueprints/`).
2. Run `python scripts/optimize-images.py`.
3. Add an entry to `content/data/gallery.ts` with a short plain caption.

---

## Non-negotiable rules

- **Never update React state during scroll.** Mutate Three.js refs directly
  inside ScrollTrigger `onUpdate`.
- **Cap pixel ratio at 2:** `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`.
- **No camera positions hardcoded in TypeScript.** Read from `cameras.json`.
  If a camera needs adjusting, fix it in Blender and re-export.
- **No geometry authored in-browser.** GLB is imported, never mutated.
- **Scroll choreography = GSAP ScrollTrigger only.** No Framer Motion, no
  Theatre.js, no Motion One.

Full constitution: [`CLAUDE.md`](./CLAUDE.md).

---

## Where does the 3D asset come from?

The GLB and JSON files in `public/3d/` are produced by the sibling repo
`blender-automation` (deterministic Blender export pipeline).

To pull the latest export:

```bash
pnpm sync:geometry
```

The script reads from a local path (configured in `scripts/sync-geometry.ts`).
If you don't have the `blender-automation` repo checked out, skip this — the
committed files in `public/3d/` are the current shipped version.

---

## Deployment

Deploys to Vercel. `vercel.json` is committed. Preview URLs generated per branch.

---

## Performance budgets (hard gates)

- Lighthouse Performance ≥ 90 desktop, ≥ 75 mobile
- LCP < 2.5 s, TTI < 4 s, CLS < 0.05
- ≥ 55 fps sustained for 30 s on M1 Air baseline
- WebGL draw calls ≤ 120 in phase 1, ≤ 300 at any peak
- First-load JS ≤ 250 KB gzipped (outside the R3F chunk)

---

## Contributing

1. Create a branch off `main`.
2. `pnpm typecheck` must pass.
3. For scroll/3D changes, test with reduced-motion enabled too.
4. Open a PR — Vercel will auto-deploy a preview URL.

## Plan and blueprints pages

`/plan/` (the fall 2026 plan and what we ask sponsors for, with sizes) and
`/blueprints/` (every Rev S drawing with dimensions and a plain explanation)
are plain HTML in `public/plan/` and `public/blueprints/`, so they load fast on
a phone and print well. They are generated, not hand-edited:

- `python scripts/static-pages/convert_images.py <path to the CAD repo's simple/ folder>`
  turns the dimensioned PNG drawings into WebP in `public/blueprints/img/`.
- `python scripts/static-pages/gen_pages.py` writes both pages. The drawing text
  lives in `scripts/static-pages/blueprints-data.json`; the milestones and the
  list of what we need are in `gen_pages.py`.

The Rev D sheets (14 Oct 2026) are listed in `REVD_SHEETS` in `gen_pages.py`; their WebP
files are `public/blueprints/img/revd-NN_slug.webp` (and `-thumb.webp`). The Rev D pack and
design spec are `public/downloads/HCSA-Rev-D-blueprint-pack-14-Oct-2026.pdf` and
`public/downloads/HCSA-Rev-D-design-spec-14-Oct-2026.pdf`. The Rev S drawing book,
`public/downloads/HCSA-Rev-S-drawings-explained-26-Sep-2026.pdf`, is kept for reference.
`public/tests/index.html` is not generated; edit it by hand.
`vercel.json` rewrites `/plan` and `/blueprints` to those pages ahead of the SPA fallback.

---

## Facility explorer (`public/explorer/`)

The Rev F facility explorer (11 Dec 2026) is a folder of static files with no build
step. It is served at `/explorer/`, inside the team area (the password gate in
`middleware.ts` covers it; add `/explorer` to the `PUBLIC` list there to open it to
everyone). Its texts are all in `public/explorer/parts.js`. Its rules: "facility",
never "habitat"; no people; mass only as the Rev F mass budget gives it, named a
planning estimate with its basis; never a statement that one launch carries it.
The model file is `models/hcsa_revF_facility.glb.json` (the Rev F GLB, gzipped and
base64 in JSON). Inter is loaded from `/fonts/`, not from Google Fonts.

## Rev F stills (`public/preview/revf/`)

Web-size copies of the Rev F model stills, used on the front page: since 25 Dec 2026
the renders of the model rebuilt with the 50 mm seat lip (`models/revF-2026-12-25/renders/`
in the project files; 1,600 px, the unlabelled exploded views 1,200 px, JPEG quality 85).
The seat lip in `scripts/revf-drawings/src/hcsa_params_revF.json` is 50 mm since the same
day, and sheet RF-05 was reissued from it.
Each caption there says which parts are drawn at true size and which are concept.
