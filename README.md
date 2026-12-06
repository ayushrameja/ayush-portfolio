# Ayush Kakkar · portfolio

> **🚧 In active development. Nothing here is ready.**
> The home page is only the opening scene (the hero) for now. Don't share or link to it yet.

Portfolio for Ayush Kakkar, Data Scientist. Planned home: **ayush.templio.app** (not deployed yet).

## Where it stands

| Part | Status |
| --- | --- |
| Hero (`components/hero/`) | Working: loading on a daylight sky → tilt down to the scene → he is revealed as a living photo → name card. Uses the real AI renders (look 702, Toronto lakeshore, CN Tower left). |
| Sections below the hero | Removed for the restart (old log, cases, spec, 3D bust). Facts stay in `content/profile.ts` and `content/cases.ts`. |
| Deploy | Not set up. Vercel project and the `ayush` CNAME on templio.app still to do. |

## Hero images

All in `public/assets/hero/`; paths, expected sizes, framing and timings are in `components/hero/config.ts`.

| File | What it is |
| --- | --- |
| `sky.jpg` | Tall sky, the top of the tilt (about 2688×4800) |
| `scene.jpg` | The empty scene (2688×1536) |
| `hero.jpg` / `hero-mobile.jpg` | The scene with him, chest-up, centred (2688×1536 / 1536×2720) |
| `cutout.webp` / `cutout-mobile.webp` | Him only, transparent, pixel-for-pixel on `hero.jpg` / `hero-mobile.jpg` |
| `scene-loop.mp4` / `scene-loop-mobile.mp4` | Optional: the empty scene moving, ~5 s, seamless. Without them the still photo stays. |

The video is only ever the empty scene; the real, still photo of him sits on top as the cut-out, so his face never changes.
Real pixel sizes are read from the files, and missing videos are simply left out. Replace files, then reload (dev) or rebuild.
The images are made with AI; the site says so in the hero (licence requirement).

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS 4 · framer-motion · pnpm

## Run it

```bash
pnpm install
pnpm dev
```

`pnpm lint` and `pnpm build` should both pass before anything is merged.

## Content rules

- Everything comes from Ayush's résumé; nothing invented.
- No phone number anywhere on the site (email and LinkedIn only).
- Ambient readouts in the hero (Toronto time, the sun curve) are computed live, not written by hand.
