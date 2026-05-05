# Deployment Guide

## Architecture

```
Frontend (Vercel) ──► Backend (Railway) ──► PostgreSQL (Railway)
                          │
                          └──► Stripe Webhook ← Stripe
```

---

## 1. Docker (Local / Any Host)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)

### Quick Start

```bash
# Copy and fill in your env vars
cp .env.example .env

# Start backend + PostgreSQL
docker compose up -d

# Run database schema
docker compose exec app node scripts/init-db.js

# Backend is now at http://localhost:3000
```

### Build and Run Manually

```bash
# Build image
docker build -t clipforge-backend .

# Run with PostgreSQL connection
docker run -p 3000:3000 --env-file .env clipforge-backend
```

---

## 2. Deploy Backend to Railway

### Prerequisites
- [Railway account](https://railway.app)
- [Railway CLI](https://docs.railway.app/develop/cli) (optional)

### Steps

1. **Create a Railway project**
   ```bash
   railway init
   ```

2. **Provision PostgreSQL**
   - In Railway dashboard, click "New" → "Database" → "PostgreSQL"
   - Copy the `DATABASE_URL` from the PostgreSQL service variables

3. **Set environment variables** in Railway dashboard:
   ```
   PORT=3000
   JWT_SECRET=<generate a random string>
   OPENAI_API_KEY=<your key>
   STRIPE_SECRET_KEY=<your stripe secret key>
   STRIPE_WEBHOOK_SECRET=<set after step 5>
   STRIPE_PRICE_ID=<your stripe price id>
   CLIENT_URL=<your vercel frontend url>
   NODE_ENV=production
   DATABASE_URL=<postgresql://... from step 2>
   ```

4. **Deploy**
   - Connect your GitHub repo in Railway dashboard (auto-detects Node.js from `Dockerfile` or `package.json`)
   - Or use Railway CLI:
     ```bash
     railway up
     ```

5. **Run database schema**
   ```bash
   # Option A: Use Railway CLI
   railway run "node scripts/init-db.js"
   
   # Option B: Railway PostgreSQL CLI
   # Copy the contents of schema.sql and paste into Railway's SQL console
   ```

6. **Set up Stripe webhook**
   - Configure in Stripe Dashboard: Settings → Webhooks → Add endpoint
   - Endpoint URL: `https://your-app.railway.app/api/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.deleted`
   - Copy the signing secret and set it as `STRIPE_WEBHOOK_SECRET`

---

## 3. Deploy Frontend to Vercel

### Steps

1. **Push to GitHub** (Vercel auto-deploys from GitHub)

2. **Import project** in [Vercel dashboard](https://vercel.com/new)
   - Select your frontend directory
   - Framework preset: Next.js (auto-detected)

3. **Set environment variable** in Vercel:
   ```
   NEXT_PUBLIC_API_URL = https://your-app.railway.app/api
   ```

4. **Deploy** — Vercel auto-builds on push

---

## 4. Local Development

### Docker (recommended)

```bash
# Start everything
docker compose up -d

# Init database
docker compose exec app node scripts/init-db.js

# View logs
docker compose logs -f app

# Frontend (separate terminal)
cd frontend && npm run dev
```

### Manual

```bash
# Terminal 1: Backend
cp .env.example .env   # Fill in your values
node server.js

# Terminal 2: Frontend
cd frontend
npm run dev

# Terminal 3: Stripe webhook forwarding
stripe listen --forward-to http://localhost:3001/api/webhook
```

---

## 5. Database Migrations

- `schema.sql` — Full schema for fresh installs
- `scripts/init-db.js` — Runs schema + all progressive migrations (safe for existing DBs)
- `server.js` auto-runs incremental migrations on startup (`ALTER TABLE ADD COLUMN IF NOT EXISTS`)

For production, run `node scripts/init-db.js` as a post-deploy step.

---

## 6. Post-Deployment Checklist

- [ ] Backend health check: `GET https://your-app.railway.app/` returns `{"status":"ok","service":"ClipForge API"}`
- [ ] Register a test user: `POST /api/auth/register`
- [ ] Generate a script: `POST /api/generate/script`
- [ ] Templates endpoint: `GET /api/templates` returns 7 seeded templates
- [ ] Stripe checkout: `POST /api/subscription/create-checkout` returns a Stripe URL
- [ ] Stripe webhook: Make a test payment, verify user upgrades to "pro" in database
- [ ] Frontend loads at your Vercel URL
- [ ] Login → Dashboard → Generate flow works end-to-end
- [ ] Daily credit: Verify `/api/generate/credits` returns `can_claim_daily` and `next_free_in_seconds`
- [ ] History: Verify `/api/generate/history` returns past generations
- [ ] Favorites: Verify `POST /api/generate/:id/favorite` toggles star status
- [ ] Stats: Verify `/api/generate/stats` returns script counts

---

## 7. Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 3001 | Backend port |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_SECRET` | Yes | — | Secret for signing auth tokens |
| `OPENAI_API_KEY` | Yes | — | OpenAI API key |
| `STRIPE_SECRET_KEY` | Yes | — | Stripe secret key (sk_...) |
| `STRIPE_WEBHOOK_SECRET` | Yes | — | Stripe webhook signing secret (whsec_...) |
| `STRIPE_PRICE_ID` | Yes | — | Stripe Price ID for the subscription |
| `CLIENT_URL` | No | `http://localhost:3001` | Frontend URL for CORS |
| `NODE_ENV` | No | `development` | `production` or `development` |
