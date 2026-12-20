# PixelMart Deployment Runbook

**Phase:** 14 — Full Execution Authorization  
**Client Branch:** `feat/phase-14-full-execution-authorization` (`322f083`)  
**Server Branch:** `feat/phase-14-full-execution-authorization` (`559e117`)

---

## Pre-Deployment Checklist

Before initiating any deployment, verify the following:

- [ ] Client `git status`: working tree clean (except committed `vercel.json`)
- [ ] Server `git status`: working tree clean (env/index carryover only)
- [ ] Local typecheck passes: `npm run type-check` on both repos
- [ ] Local build passes: `next build` (client), `npm run build` (server)
- [ ] Playwright E2E: `42/42` passed
- [ ] `.env.local` files exist and are gitignored
- [ ] No live Stripe mode configured
- [ ] Remote SHAs match local `HEAD` on both repos

**If any check fails, fix before proceeding.**

---

## Client Deployment (Vercel)

### Step 1: Connect Repository

1. Go to https://vercel.com
2. Sign in (or create account)
3. Click "Add New..." → "Project"
4. Import repository: `PIXELMART_client` from GitHub
5. Framework: Next.js (auto-detected)
6. Root Directory: `.` (default)

### Step 2: Configure Environment Variables

In the Vercel dashboard, add these env vars:

| Variable | Value | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://your-server-domain.com/api` | Production API base URL |
| `NEXT_PUBLIC_SITE_URL` | `https://your-client-domain.com` | Production site URL |

**Do not set these in `vercel.json` — set them in the dashboard.** The `vercel.json` only has build config.

### Step 3: Trigger Deployment

1. Go to "Deployments" tab
2. Click "Deploy"
3. Select "Trigger Deploy — Pull Request Comment" or "Deploy Branch"
4. Branch: `feat/phase-14-full-execution-authorization`
5. Wait for build to complete (typically 2-5 minutes)

### Step 4: Verify Deployment

1. Open the provided Vercel URL in Chrome
2. Verify homepage loads
3. Check browser console for errors (F12 → Console)
4. Verify API calls reach the server `/health` endpoint
5. Test responsive layouts at mobile widths

### Step 5: Rollback (if needed)

1. In Vercel dashboard → Deployments
2. Find the deployment
3. Click "Rollback" to previous successful deploy

---

## Server Deployment (Render/Fly.io/Heroku)

### Render.com Deployment

1. Go to https://render.com
2. Sign in (or create account)
3. New Web Service → Connect GitHub repo `PIXELMART_server`
3. Name: `pixelmart-server` (or preferred)
4. Environment: Node
5. Build Command: `npm run build`
6. Start Command: `node dist/server.js`
7. Node Version: `20.x`
8. Add Environment Variables (from `.env.local`, excluding real secrets):
   - `NODE_ENV=development` (or `production`)
   - `PORT=4000`
   - `MONGODB_URI` (MongoDB Atlas connection string)
   - `BETTER_AUTH_SECRET` (generate strong random)
   - `JWT_SECRET` (generate strong random)
   - `STRIPE_SECRET_KEY=sk_test_...` (TEST MODE)
   - `STRIPE_WEBHOOK_SECRET=whsec_...`
   - `CLIENT_ORIGINS=http://localhost:3000` (or prod URL)
   - `BETTER_AUTH_URL=https://your-server-domain.com`
   - `AI_ENABLED=false`
   - `AI_PROVIDER=groq`
   - `AI_MODEL=openai/gpt-oss-20b`
   - (Comment out Google OAuth if not enabled)

### Step 6: Provision MongoDB Atlas

1. Go to https://www.mongodb.com/atlas.com
2. Create free account / new organization
3. Build a new cluster (Free tier: M0/Small)
4. Whitelist `0.0.0.0/0` for IP access (or use VPC peering)
5. Get the connection string: `mongodb+srv://<username>:<password>@cluster0.mongodb.net/pixelmart?retryWrites=true&w=majority`
6. Add this as the `MONGODB_URI` env var in Render

### Step 7: Deploy

1. Click "Create Web Service"
2. Wait for build to complete (`npm run build`)
3. Once live, open the provided URL in Chrome
4. Test `GET /health` endpoint: `https://your-render-service.onrender.com/health`
5. Verify JSON response with `status`, `uptimeSeconds`, `requestId`

### Step 8: Configure Stripe Webhooks

1. Go to https://dashboard.stripe.com/test/apis
2. Copy the webhook signing secret
3. Set as `STRIPE_WEBHOOK_SECRET` env var in Render dashboard
4. Set up webhook endpoint in Stripe: `https://your-server-domain.com/api/webhook/stripe`
5. Events to subscribe to:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `payment_intent.payment_failed`
   - `payment_intent.succeeded`

### Step 9: Rollback

1. In Render dashboard → Web Service → Deploys
2. Find the deployment
3. Click "Delete" or revert to previous deploy
4. Or: `git checkout <previous-SHA>` on the branch; redeploy

---

## End-to-End Verification (Post-Deployment)

### Client-Side Tests (in Chrome)

| Test | URL/Endpoint | Expected |
|---|---|---|
| Homepage loads | `/` | ✅ HTML renders, no console errors |
| Authentication flow | `/sign-in`, `/sign-up` | ✅ Forms work, redirects |
| Buyer dashboard | `/account` | ✅ Role-protected, stats display |
| Seller dashboard | `/seller` | ✅ 403 if not seller |
| Product browse | `/explore` | ✅ Search, filters, pagination work |
| Product detail | `/products/[id]` | ✅ Details load, reviews section |
| Checkout | `/checkout` | ✅ Stripe TEST MODE session creates |
| Order history | `/buyer/orders` | ✅ List shows orders |
| Reviews | `/products/[id]/reviews` | ✅ Only paid purchases can review |
| AI recommendations | explore page | ✅ Shows approved products; falls back to popular |

### Server-Side Tests (via API or curl)

| Endpoint | Expected |
|---|---|
| `GET /health` | `{"status":"ok","uptimeSeconds":<num,"requestId":"<id>"}` |
| `POST /api/auth/sign-up/email` | `201` + user created |
| `GET /api/products` | List of approved products |
| `GET /api/orders` | Orders filtered by user role |
| `POST /api/orders` | Order created with correct commission |
| `POST /api/webhook/stripe` | `200 received: true` for valid sig |

### Full Workflow Tests

1. **Buyer journey:** Sign up → Browse products → Add to cart → Checkout (Stripe TEST MODE) → Order confirmed → Write review (only if paid) → Logout
2. **Seller journey:** Sign up → Apply as seller → Admin approves → Add products → Set prices → Orders come in → View analytics → Withdraw earnings (conceptual)
3. **Admin journey:** Create admin account → Approve seller application → Moderate products → View analytics

### Responsive Verification

Test these widths in Chrome DevTools (F12 → Toggle device toolbar):
- 320px, 360px, 390px (mobile)
- 768px, 1024px (tablet/laptop)
- 1280px, 1440px (desktop)

Verify no horizontal overflow at any width.

---

## Database Migration (if needed)

### Adding/Changing Indexes

1. Edit `src/config/indexes.ts` add/modify index definitions
2. Run `npm run build` on server
3. Redeploy server
4. **Or** use MongoDB Atlas UI to add indexes manually
5. Verify with: `db.getCollection('orders').getIndexes()`

### Safe Data Changes

- **Never** directly modify production MongoDB data via shell unless absolutely required
- Use seeded E2E tests or API endpoints for data operations
- If migration is required, create a migration script that runs `$merge` or `$set` operations
- Always backup before migration: `mongodump --uri="<MONGODB_URI>"`

---

## Emergency Rollback Procedure

### If deployment breaks production:

1. **Client (Vercel):** Immediately rollback via Vercel dashboard
2. **Server:** `git checkout <previous-SHA> && npm run build && node dist/server.js`
3. **Database:** If schema changed, run migration down script; or restore from mongodump
4. **Stripe:** Webhook endpoint remains; no code change needed if only env vars changed
5. **Communicate:** Notify all stakeholders that rollback in progress

---

## File Summary

| File | Purpose | Location |
|---|---|---|
| `vercel.json` | Vercel build config | `PIXELMART_client/` (committed) |
| `.env.local` | Client local env (gitignored) | `PIXELMART_client/` |
| `.env.example` | Client env placeholders | `PIXELMART_client/` (gitignored, allowed) |
| `.env` | Server local env (generated from .env.example) | `PIXELMART_server/` (gitignored) |
| `.env.local` | Server local env overrides | `PIXELMART_server/` (gitignored, created) |
| `PHASE_14_DELIVERY_REPORT.md` | Delivery documentation | `PIXELMART_client/` (committed) |
| `PRODUCTION_READINESS_CHECKLIST.md` | Verification checklist | `PIXELMART_client/` (created) |
| `DEPLOYMENT_RUNBOOK.md` | Step-by-step deploy guide | `PIXELMART_client/` (created) |

---

## Declaration

All local verification gates pass. Production infrastructure deployment requires 
browser-based setup via provider dashboards (Vercel, Render, MongoDB Atlas, Stripe). 
No secrets committed to Git. Stripe TEST MODE only. No live mode enabled. 
This runbook is ready for use once explicit deployment approval is given.

**Next: Obtain explicit user approval for production deployment.**