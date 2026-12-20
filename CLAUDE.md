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
  (`bg-canvas`, `text-ink`, `text-accent`, `font-display`, `border-line`, …)
- Self-hosted variable fonts (Fontsource): Space Grotesk (display), Inter (body), JetBrains Mono
- `astro-icon` + `@iconify-json/lucide` for icons (`<Icon name="lucide:..." />`)
- `@astrojs/sitemap` for sitemap; `@` path alias → `src/` (set in `astro.config.mjs` + `tsconfig`)

## Commands

```bash
npm run dev        # dev server at :4321
npm run build      # static build → dist/
npm run preview    # preview the built site
node scripts/gen-images.mjs   # regenerate public/og.png + icon-apple.png
node scripts/gen-logo-still.mjs  # regenerate the hero's still of the 3D logo (see the file header)
```

## Conventions

- **All content lives in `src/data/site.ts`** — services, products, stats, clients, workshops,
  nav, contact. Never hardcode copy in markup; import from `@/data/site`.
- Use **design tokens / utilities**, not raw hex. Reusable utilities (`container-app`, `eyebrow`,
  `glass`, `bg-grid`, `glow-accent`, `text-gradient`, `.reveal`) are defined in `global.css`.
- Scroll-in animation: add class `reveal` (and optional `data-delay="1..5"`); an
  IntersectionObserver in `Base.astro` reveals it. Always degrade under `prefers-reduced-motion`.
- Accent colors per domain: blue (`accent`) default, plus `teal`, `violet`, `amber` for variety.
- Motion layer: `src/scripts/motion.ts` (GSAP + ScrollTrigger + SplitText, Lenis smooth scroll
  on desktop) is lazy-loaded by `Base.astro` and never for reduced motion. Effects are opt-in by
  attribute: `data-split` (heading words rise; `="hero"` = per-letter 3D), `data-count` (number
  counts up), `data-tilt` (pointer tilt + glare; set `--tilt-tone`), `data-magnetic`,
  `data-kinetic` (velocity-driven type rows), `data-stack-item` (sticky product deck on /products/),
  `data-steps`, `data-parallax`, `data-scrub` (words light up with scroll), `data-clip` (photo
  wipe-in), `data-zoom` (screenshot straightens on scroll), `data-drift` (sliding outline word),
  `data-nav` (header hover pill). Also a pointer light (`.cursor-light`) and cross-page View
  Transitions (global.css). Section headings use `data-split` instead of `.reveal`.
- `PageHeader` takes `ghost="Word"` for the drifting outline word, and a slot under the subtitle.
- Particle wave: `src/scripts/hero-wave.ts` — raw-WebGL 3D wave (no three.js, ~2 kB), runs on
  phones too. Drop it in anywhere with `<WaveField class="absolute …" />` (gating lives there);
  used by the home hero, every PageHeader, product pages and the 404.
- Brand mark: `src/components/CubeLogo.astro` (three nested isometric cubes; inner cube blue).
- Homepage logo journey: `components/sections/LogoJourney.astro` wraps the hero and the three
  featured products. On capable desktops (wide screen, mouse, WebGL2, no reduced motion; the gate
  is an inline script at the top of that file, which sets `.journey-on` on `<html>` before first
  paint) one pinned full-viewport canvas draws the logo as three real 3D pieces
  (`src/scripts/journey/`): `geometry.ts` builds the pieces, `look.ts` owns how they are drawn
  (materials, glow, the lights running along the edges, photos on the faces), `index.ts` owns
  where they go. The pieces fly between boxes marked `data-journey-slot` (hero logo → one per
  product, `data-piece="0|1|2"` → logo again), so moving a slot in the markup moves the logo; no
  pixel offsets anywhere. Utilities prefixed `journey:` apply only in that mode. Everywhere else
  (phones, tablets, reduced motion, no WebGL, a machine too slow to keep up) the same markup is
  the hero with a still of the 3D logo plus ordinary product cards. The still
  (`src/assets/images/brand/logo-3d.webp`) and the corner positions its CSS lights follow
  (`src/data/logo-still.json`) are rendered from the live scene by `scripts/gen-logo-still.mjs`:
  run it again after changing how the 3D logo looks, or the two will drift apart. The pictures
  each cube carries are `journeyShots` in `src/data/site.ts`. three.js is loaded only for this
  and is pinned to a patch range because `journey/bloom.ts` leans on its bloom pass internals.
- Header (`components/Header.astro`) has a working mobile menu + scroll-aware chrome.

## Deploy

Push to `main` → `.github/workflows/deploy.yml` (withastro/action → GitHub Pages).
Custom domain via `public/CNAME`. Repo Pages source must be **GitHub Actions**.
