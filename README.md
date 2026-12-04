# Cadence — Personal Goal Journal

A warm-minimalist daily, weekly, and monthly goal tracker built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PWA support**, and optional **Supabase** multi-device cloud sync.

## Features

- **Daily Check-In**: 3-state habit logging (`Unlogged` / `Done` or `Avoided` / `Missed`), date switcher + 7-day strip, streak tracking, and auto-saved daily notes.
- **Weekly & Monthly Goals**: Standalone checkboxes, count targets (e.g. `Workout / Gym 3x`), and automatic rollups linked to daily habits (e.g. `Cook 5 days this week`).
- **History & Streaks**: Current/best streak cards, 30-day completion rates, interactive 7-day habit matrix, and a monthly calendar heatmap.
- **Offline-First + Cloud Sync**: Works immediately in `localStorage` (`Local Only` mode) with JSON export/import backups, or sign in with Supabase (Email/Password or Magic Link) to sync automatically across your phone and laptop.
- **Installable PWA**: Installable via **Add to Home Screen** on iOS Safari and Android Chrome.

---

## Local Development

```powershell
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Enabling Multi-Device Cloud Sync (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run [`supabase/schema.sql`](supabase/schema.sql) to create the `public.user_goal_states` table and Row Level Security policies.
3. In **Project Settings → API Keys**, copy your **Project URL** and **Publishable key** (`sb_publishable_...`).
4. Copy `.env.example` to `.env.local` and fill in your values:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key-here
   ```
5. Restart `npm.cmd run dev`. Click **Sign In** in the top navigation bar to create an account or sign in with a magic link.

---

## Deploying to Vercel (Access from Your Phone)

1. Push this repository to GitHub.
2. Import the project in [vercel.com](https://vercel.com) (framework: **Next.js**).
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy to get your live HTTPS URL (e.g. `https://your-app.vercel.app`).
5. In Supabase **Authentication → URL Configuration**:
   - Set **Site URL** to your Vercel URL (`https://your-app.vercel.app`).
   - Add your Vercel URL (`https://your-app.vercel.app/**`) and `http://localhost:3000/**` to **Redirect URLs** so email confirmations and Magic Links redirect properly.

### Installing on Your Phone

- **iPhone (Safari):** Open your deployed URL → tap the **Share** icon → **Add to Home Screen**.
- **Android (Chrome):** Open your deployed URL → tap the **⋮** menu → **Install app** (or **Add to Home screen**).
