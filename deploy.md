# Deployment Guide

## Architecture

```
Frontend (Vercel) ──► Backend (Railway) ──► PostgreSQL (Railway)
                          │
                          └──► Stripe Webhook ← Stripe
```

---

## 1. Deploy Backend to Railway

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
   ```bash
   # Connect your repo or use Railway CLI
   railway up
   ```
   Or connect your GitHub repo in Railway dashboard.

5. **Run database schema**
   - Use Railway's PostgreSQL CLI or any Postgres client to run `schema.sql`

6. **Set up Stripe webhook**
   ```bash
   # Get your Railway backend URL, then configure Stripe:
   stripe listen --forward-to https://your-app.railway.app/api/webhook
   # Copy the webhook signing secret to RAILWAY_STRIPE_WEBHOOK_SECRET
   ```
   Or configure in Stripe Dashboard: Settings → Webhooks → Add endpoint
   - Endpoint URL: `https://your-app.railway.app/api/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.deleted`

---

## 2. Deploy Frontend to Vercel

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

## 3. Local Development

```bash
# Terminal 1: Backend
cd backend
cp .env.example .env   # Fill in your values
node server.js          # Runs on port 3001

# Terminal 2: Frontend
cd frontend
npm run dev             # Runs on port 3001 (Next.js auto-picks 3001 if 3000 taken)

# Terminal 3: Stripe webhook forwarding (for testing payments locally)
stripe listen --forward-to http://localhost:3001/api/webhook
```

---

## 4. Post-Deployment Checklist

- [ ] Backend health check: `GET https://your-app.railway.app/` returns `{"status":"ok","service":"ClipForge API"}`
- [ ] Register a test user: `POST /api/auth/register`
- [ ] Generate a script: `POST /api/generate/script`
- [ ] Templates endpoint: `GET /api/templates` returns 7 seeded templates
- [ ] Stripe checkout: `POST /api/subscription/create-checkout` returns a Stripe URL
- [ ] Stripe webhook: Make a test payment, verify user upgrades to "pro" in database
- [ ] Frontend loads at your Vercel URL
- [ ] Login → Dashboard → Generate flow works end-to-end

---

## 5. Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Backend port (default: 3001) |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret for signing auth tokens |
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key (sk_...) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret (whsec_...) |
| `STRIPE_PRICE_ID` | Yes | Stripe Price ID for the subscription |
| `CLIENT_URL` | No | Frontend URL (default: http://localhost:3001) |
| `NODE_ENV` | No | `production` or `development` |
