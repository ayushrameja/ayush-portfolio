# Ayush Kakkar · portfolio

> **🚧 In active development. Nothing here is ready.**
> Design, copy, charts and the 3D hero are all work in progress and will change. Don't share or link to it yet.

Portfolio for Ayush Kakkar, Data Scientist. Planned home: **ayush.templio.app** (not deployed yet).

## Where it stands

| Part | Status |
| --- | --- |
| 3D hero bust | Stand-in mannequin drawn as dots. Waiting on the real model (`public/models/ayush-head.glb`), then it becomes a shaded, stylised bust that dissolves into dots on scroll. |
| Case-study story | Scroll-driven dot charts for the four cases. Working; charts use **illustrative sample data**, not real figures. |
| Sections below the hero | Log, case cards, spec sheet, contact: v1 styling, restyle pending. |
| Case pages (`/cases/*`) | Working, v1 styling. |
| Deploy | Not set up. Vercel project and the `ayush` CNAME on templio.app still to do. |

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS 4 · three.js · framer-motion · Lenis · pnpm

## Run it

```bash
pnpm install
pnpm dev
```

`pnpm lint` and `pnpm build` should both pass before anything is merged.

## Content rules

- Everything comes from Ayush's résumé; nothing invented.
- No phone number anywhere on the site (email and LinkedIn only).
- Charts are recreations with sample data and say so on the page.
