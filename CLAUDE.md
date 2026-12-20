# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project overview

Marketing website for **Earthling Aidtech Private Limited** (earthlingaidtech.com) — a
multidisciplinary tech company (EdTech, agentic AI, robotics/embedded, software, workshops, R&D).
Rebuilt from scratch (2026) with **Astro + Tailwind v4**, deployed to **GitHub Pages**.
Tagline: _Engineering Intelligence. Empowering Humans._

> History: the previous version was a hand-written static HTML/CSS/vanilla-JS site (Three.js +
> GSAP, a 3D cube nav). That code is preserved in git history; this tree is the Astro rebuild.

## Tech stack

- **Astro 5** (static output) · **Tailwind CSS v4** via `@tailwindcss/vite` (no `tailwind.config`)
- Design tokens are CSS-first in `src/styles/global.css` under `@theme` → become utilities
  (`bg-canvas`, `bg-surface`, `bg-sun`, `text-ink`, `text-muted`, `border-line`, …)
- One self-hosted variable font: Anek Latin (Ek Type), declared in `components/Fonts.astro`
- `astro-icon` + `@iconify-json/lucide` for icons (`<Icon name="lucide:..." />`)
- `@astrojs/sitemap` for sitemap; `@` path alias → `src/` (set in `astro.config.mjs` + `tsconfig`)

## Commands

```bash
npm run dev        # dev server at :4321
npm run build      # static build → dist/
npm run preview    # preview the built site
node scripts/gen-images.mjs   # regenerate public/og.png + icon-apple.png
```

## Conventions

- **Shared content lives in `src/data/site.ts`**: services, products, stats, clients, workshops,
  nav, contact. Import it from `@/data/site`; don't repeat it in markup.
- Use **design tokens / utilities**, not raw hex. Custom utilities: `container-app`, `section-y`, `link`.
- Brand mark: `src/components/CubeLogo.astro` (three nested isometric cubes; inner cube blue).
- Product listings use `ProductTile.astro`; every inner page starts with `PageHeader.astro`.

### Look and voice (keep it this way)

The site was redesigned in December 2026 specifically to stop looking AI-generated.

- White page, near-black type, one flat marigold (`sun`) for page headers and the footer call to
  action. No second accent colour. Never use `sun` for text on white.
- Real photos of our kiosk, labs and workshops carry the pages.
- Structure comes from type size, space and ruled lines. No card grids, rounded boxes, pill badges,
  icon tiles, small uppercase labels above headings, or 01/02/03 numbering.
- No gradients, glows, glass, marquees, cursor effects or scroll animation.
- Plain copy: say what the thing does and who uses it. No slogans, no "not X, but Y" lines, no em
  dashes. Only state numbers that are real.

## Deploy

Push to `main` → `.github/workflows/deploy.yml` (withastro/action → GitHub Pages).
Custom domain via `public/CNAME`. Repo Pages source must be **GitHub Actions**.
