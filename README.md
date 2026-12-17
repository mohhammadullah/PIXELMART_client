# PixelMart Client

Frontend for the PixelMart digital-product marketplace. Phase 1 establishes the
Next.js App Router scaffold, strict TypeScript, Tailwind CSS v4, a shadcn-style
component foundation, Framer Motion, Lucide icons and the brand design system.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript strict check |

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Only `NEXT_PUBLIC_*` variables may be used in client code. Never commit a real
`.env` file.

## Routes (Phase 1)

- `/` — brand overview
- `/design-system` — living reference for colour, type and components

Marketplace features arrive in later phases. This repository contains no
authentication, payments, AI or fabricated marketplace data.

## Design quality

Unslop is a mandatory design quality gate. Project context lives in
`.unslop-anything/chart.md` and review visits in `.unslop-anything/visits/`.
