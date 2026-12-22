# FunnelLens Frontend

Static Astro 7 + React 19 frontend for FunnelLens, built with [Bun](https://bun.com).

Backend API: `https://api-funnelens.bwx1y.my.id` (OpenAPI docs at `/docs/json`).

## Commands

```bash
bun install       # install dependencies
bun run dev       # dev server (Astro, port 4321)
bun run build     # production build to dist/
bun run preview   # preview the production build
bun run typecheck # typecheck (not a clean baseline; some known errors)
```

Note: there are no `test` or `lint` scripts. `bun check` / `bun fmt` / `bun run index.ts` do not exist in this project.

## Structure

- `src/pages/index.astro` — marketing landing page; styles/scripts in `public/landing.css` and `public/landing.js`.
- `src/pages/dashboard.astro` — legacy single-page dashboard shell (static HTML + large inline JS; loads `/insights.js`, `/features.js`, `/live.js` from `public/`).
- `src/pages/app.astro` — compatibility redirect: `?login=1` → `/login`, otherwise → `/dashboard`.
- `src/pages/{login,register,forgot-password,reset-password,verify-email}.astro` — auth pages using `src/layouts/AuthLayout.astro` and React forms from `src/components/auth/*`.
- `src/lib/auth.ts` — auth API client. `public/` holds legacy dashboard/landing CSS, JS, and fonts.

Dashboard routes are hash-based (`#ringkasan`, `#funnel`, etc.); the landing page redirects known old hashes to `/app` + hash.

## Deployment

Docker multi-stage build: `oven/bun:1-alpine` runs `bun install --frozen-lockfile` + `bun run build`, then `nginx:alpine` serves `dist/`. `docker-compose.yml` maps host port `3000` to container port `80`.

`PUBLIC_API_BASE` is baked at build time.
