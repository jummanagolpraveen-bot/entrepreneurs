# Deploying Cash Runway (Vercel + Supabase PostgreSQL)

This guide deploys **both** the React PWA front end and the Express API as one **Vercel** project, backed by **Supabase PostgreSQL**.

> **Important:** Database migrations (`prisma migrate deploy`) are **never** run inside the Vercel Function at startup. You run migrations once from your laptop (or CI) before or right after deploying.

---

## Step 1: Create the Supabase PostgreSQL Database

1. Go to [supabase.com](https://supabase.com) and sign in (or create a free account).
2. Click **New project**, choose your organization, name it `cash-runway`, pick a strong database password (save it somewhere safe), and choose the **Mumbai (`ap-south-1`)** or **Singapore (`ap-southeast-1`)** region. Click **Create new project** and wait ~2 minutes.
3. In the left sidebar, click **Project Settings** → **Database** (or click **Connect** at the top of the dashboard).
4. Copy **two** PostgreSQL connection strings (replace `[YOUR-PASSWORD]` with your database password):
   - **Pooled URL (`DATABASE_URL`) — Transaction Pooler (port `6543`)**  
     Used by the Vercel Serverless Function at runtime:
     ```text
     postgresql://postgres.<project-ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require
     ```
   - **Direct / Session Pooler URL (`DIRECT_URL`) — port `5432`**  
     Used **only** by `prisma migrate deploy`:
     ```text
     postgresql://postgres.<project-ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require
     ```
     *(If your network supports IPv6, you can also use Supabase's Direct Connection on port `5432`.)*

---

## Step 2: Run the Database Migration Safely

Run this **once** from your laptop (in `server/`) before users hit the live site:

In PowerShell (Windows):
```powershell
cd C:\Users\Hp\entrepreneurs\server
$env:DATABASE_URL="PASTE_YOUR_POOLED_6543_URL"
$env:DIRECT_URL="PASTE_YOUR_DIRECT_OR_SESSION_5432_URL"
npx prisma migrate deploy
```

You should see `1 migration found in prisma/migrations` and `The following migration(s) have been applied`.

---

## Step 3: Deploy Front End + Express API to Vercel

1. Push this repository to **GitHub** (make sure `.env` is **not** committed).
2. Go to [vercel.com](https://vercel.com), click **Add New… → Project**, and import your GitHub repository.
3. Keep the **Root Directory** as `./` (the project root). `vercel.json` automatically configures:
   - Static front-end build (`dist/`)
   - Express API Vercel Function (`/api/index.ts`)
   - `/api/*` rewrite to `/api/index` and SPA fallback to `/index.html`
4. Open **Environment Variables** in Vercel and add these **Production** variables:

| Variable | Value | Secret? |
| --- | --- | --- |
| `NODE_ENV` | `production` | No |
| `REPO_DRIVER` | `prisma` | No |
| `DATABASE_URL` | Your Supabase **Transaction Pooler (port 6543)** URL (`?pgbouncer=true&sslmode=require`) | **Yes** |
| `DIRECT_URL` | Your Supabase **Session Pooler / Direct (port 5432)** URL (`?sslmode=require`) | **Yes** |
| `JWT_SECRET` | A random 32+ character string (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) | **Yes** |
| `CORS_ORIGINS` | `https://your-app-name.vercel.app` (your exact Vercel URL, no `*`, no `localhost`) | No |
| `VITE_API_BASE_URL` | `/api` | No |

5. Click **Deploy**.
   - Note: On the very first deploy, if you didn't know your exact `https://your-app-name.vercel.app` URL beforehand, update `CORS_ORIGINS` in **Vercel → Settings → Environment Variables** after the first deploy and click **Redeploy**.

---

## Step 4: Verify Live Health

Open `https://your-app-name.vercel.app/api/health` in your browser.
You should see:
```json
{ "status": "ok", "db": "up" }
```

---

## Operations & Maintenance

### Reading Logs
- In **Vercel Dashboard → Project → Logs** (or **Deployments → Functions → `/api/index`**), every API request outputs structured JSON (`requestId`, `method`, `path`, `statusCode`, `durationMs`) with zero passwords, tokens, or phone numbers.

### Rolling Back a Bad Deploy
- Go to **Vercel Dashboard → Deployments**, find the previous working deployment, click the **`...` menu → Instant Rollback**.

### Rotating `JWT_SECRET`
1. Generate a new 32+ char hex secret.
2. Update `JWT_SECRET` in **Vercel → Settings → Environment Variables** and **Redeploy**.
3. Existing users will be signed out cleanly (401 clears client state) and can log back in immediately.

### Backing Up & Restoring (Supabase)
- Supabase takes automatic daily backups on paid plans. For a manual backup on any plan, run:
  ```bash
  pg_dump "<DIRECT_URL>" -Fc -f cash_runway_backup.dump
  ```
- To restore:
  ```bash
  pg_restore --clean --if-exists -d "<DIRECT_URL>" cash_runway_backup.dump
  ```

### Free Uptime Monitor
- Sign up at [uptimerobot.com](https://uptimerobot.com) (free) and add an **HTTP(s)** monitor for `https://your-app-name.vercel.app/api/health` every 5 minutes.
- **Note on Free Tiers:** Supabase free projects may pause after 7 days of zero database activity. If paused, open the Supabase dashboard and click **Restore project** before a demo.
