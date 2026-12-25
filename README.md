# PixelMart Client

PixelMart is a digital-product marketplace web app (academic/demo project) where buyers can discover and purchase digital products, sellers can apply and manage listings, and admins can moderate marketplace operations. This repository contains the Next.js frontend.

## Live Deployment

- Production client: https://pixelmart-client-eight.vercel.app
- Production API: https://pixelmart-server-b1vu.onrender.com
- Client repository: https://github.com/mohhammadullah/PIXELMART_client
- Server repository: https://github.com/mohhammadullah/PIXELMART_server

## Technologies (from `package.json`)

| Area | Package / stack |
|---|---|
| Framework | Next.js `16.5.3` (App Router), React `19.3.0`, React DOM `19.3.0` |
| Language | TypeScript `^5.7.2` (strict) |
| Styling | Tailwind CSS `^4.3.5`, `@tailwindcss/postcss`, `tailwind-merge`, `clsx`, `class-variance-authority` |
| UI primitives/icons | `@radix-ui/react-slot`, `lucide-react`, `framer-motion` |
| Auth client | `better-auth` (client integration) |
| Testing (installed) | `@playwright/test`, `playwright` (E2E specs under `tests/e2e`) |
| Tooling | ESLint (`eslint`, `eslint-config-next`) |

## Implemented Features

- **Public marketplace & exploration:** Home page, Explore catalog, category pages, product detail pages, and AI assistant page.
- **Search/filter/sort/pagination:** Explore page supports search, category filter, min/max price inputs, sort (`newest`, `price-asc`, `price-desc`), page size, and pagination (backed by API query params).
- **Product detail & preview:** Product detail shows metadata, preview image (when available), tags, seller/format/size/rating, wishlist action (buyer), buy-now action, and add-to-cart action.
- **Buyer cart (local, per-user):** `/cart` stores cart item IDs in browser `localStorage` keyed by the signed-in user. Supports add, duplicate prevention, remove, fixed quantity 1 (digital products), subtotal/discount/final total display, empty state, continue shopping, and proceed-to-checkout.
  - **Per-item checkout limitation (disclosed):** the existing order/Stripe checkout flow is single-product. Cart can hold multiple items, but checkout starts one available digital item at a time (server revalidates price/status/approval before order creation).
- **Authentication & role-aware navigation:** Sign in/sign up pages, session-aware header/dashboard navigation, protected dashboard views, and role-based workspace navigation (Buyer/Seller/Admin).
- **Buyer dashboard:** Overview (`/account`), orders list/detail, wishlist, insights, cart, and order download action for paid/delivered orders.
- **Seller dashboard:** Overview, product create/edit pages, seller orders list/detail, analytics, and seller application page.
- **Admin dashboard:** Analytics, user management, seller applications review, and product moderation pages.
- **Seller application workflow:** Buyer can apply to become a seller; admin review/decision UI is available in admin applications page.
- **Stripe TEST MODE checkout:** Product buy flow creates an order and checkout page starts a Stripe Checkout session through the API. UI clearly indicates Stripe test mode (no real-money claim).
- **AI assistant/recommendations:** Assistant page and recommendation components (For You / similar/trending) consume backend recommendation/assistant APIs.
- **Policy pages:** Public Privacy Policy (`/privacy-policy`) and Terms & Conditions (`/terms`) with footer links.

## Local Development

### Prerequisites
- Node.js `>=20` (see `package.json` engines)
- npm
- Running PixelMart API (local or deployed) for data/auth/checkout features

### Setup
```bash
npm install
cp .env.example .env.local
npm run dev
```

The app runs at `http://localhost:3000` by default.

## Environment Variables

Copy `.env.example` to `.env.local`. Only `NEXT_PUBLIC_*` variables may be exposed to client code.

| Variable | Required | Purpose | Example (from `.env.example`) |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Base URL for PixelMart API requests | `http://localhost:4000` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public site URL used by the app | `http://localhost:3000` |

Do not commit real `.env.local` values.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create production build |
| `npm run start` | Run production server locally |
| `npm run lint` | Run ESLint (`eslint .`) |
| `npm run type-check` | Run TypeScript checks (`tsc --noEmit`) |

## Testing Notes

- Playwright is installed and E2E specs exist in `tests/e2e/`.
- There is no `npm test` script in `package.json`. Run Playwright directly if needed (for example `npx playwright test`), with appropriate local test environment setup.

## Deployment (Vercel)

1. Import the client repository into Vercel.
2. Set environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_API_URL` (production API URL)
   - `NEXT_PUBLIC_SITE_URL` (production client URL)
3. Deploy the authorized branch.
4. Verify public routes (`/`, `/explore`, `/cart`, `/privacy-policy`, `/terms`, `/sign-in`, `/sign-up`) and authenticated dashboard flows.

## Known Limitations / Notes

- Cart is stored in browser localStorage per signed-in user (not a server-side cart). Adding items does not create orders.
- Checkout is single-product per Stripe/order flow; cart checkout proceeds one available item at a time.
- Stripe integration is **TEST MODE** only. No real-money payments should be claimed.
- Google login availability depends on server-side Better Auth/Google configuration.
- AI features depend on server configuration and provider availability.
- Real buyer download for the legacy paid Card Kit order is currently blocked in production because the original stored asset is missing (server-side storage/object issue), not because of the UI route.
- Three legacy approved products currently have missing stored object/preview assets (`PixelMart Test UI Card Kit`, `Public Sans`, `Inter`). Original files were not fabricated/replaced.
- Genuine reviews are real verified-purchase reviews only. As of final audit, 1 genuine review exists (no fake reviews created).
- This is an academic/demo project; policy pages are transparency documents, not legal certification.

## Final Submission (2026-12-25)

- Final client branch/SHA: `feat/phase-14-full-execution-authorization` @ `5afe52b561bc7a2f2ef2f90f2edfe57bfdfb06f9`
- Final server branch/SHA: `feat/phase-14-full-execution-authorization` @ `ded4be53057cf8db9b8c425ffcff74c661b1d60c`
- Production client: https://pixelmart-client-eight.vercel.app (Vercel, READY)
- Production API: https://pixelmart-server-b1vu.onrender.com
- Branding: original PixelMart pixel-P logo, favicon/app icons, manifest, and OG metadata included.
- Verified TEST MODE purchase: one real $5.00 Stripe TEST MODE checkout completed (Code Card Pack), order paid, 10%/90% split recorded, download available, genuine verified-purchase review submitted and visible.
- Quality gates: type-check PASS, lint PASS (0 errors), build PASS, Playwright E2E 60/60 PASS.
- Admin password is not included in repo/docs; provide via secure submission channel.
