# Roam — Offline Travel Planner PWA

Minimalist, mobile-first, 100% offline day-by-day travel planner inspired by Wanderlog. No account, no server, no API keys.

## Features
- **Multi-trip switcher:** Create, edit, and switch between trips with dates, optional currency symbol, and optional cover photo.
- **Day-by-day vertical timeline:** Auto-generated days from trip dates, sticky horizontal day-jump bar, numbered coral pins, daily transit & cost summary, drag-and-drop or up/down reordering, and move-to-another-day.
- **Place cards:** Time ranges, category pills, Google Maps link (opens in a new tab), notes, optional cost estimate, and multiple photos (compressed client-side and stored in IndexedDB) with a tap-to-view lightbox.
- **Commute connectors:** Tap between any two stops to set mode (walk, train, drive, bus, bike, ferry), duration, and optional transit note.
- **Companion tabs:** **Ideas** (country/category filters, `Pick a Spot` randomizer, one-tap Assign to Day), **Bookings** (confirmation codes with one-tap Copy), **Packing** (live counter, categories, Uncheck all, starter checklist), and **History** (visited places across all trips with ratings, "Go again?" verdicts, vibe tags, practical tips, search, summary strip, Share Spot copy, and Add-to-Trip).
- **Backup, Docs & print:** Export any single trip to a formatted offline **`.docx`** file (Word / Google Docs / Pages), export/import full JSON backups (including countries, history reviews, and photos), and print/save as PDF inside Settings.
- **Couple Sync (Supabase):** Optional email/password sign-in with a shared space invite code, Realtime live updates, private Storage photo sync, and offline-first conflict-safe merging on top of `IndexedDB`.
- **100% offline:** Full app shell cached by `sw.js`, all trips and photos stored locally in `IndexedDB`.

## Couple Sync Setup (Already Linked)
Roam is connected to the `Roam Travel Planner` Supabase project (`supabase-config.js`, schema in `supabase-schema.sql`):
1. Open the cloud icon in the header (or **Settings → Couple Sync**).
2. Create an account (or sign in) with your email and password.
3. One partner clicks **Create space & get invite code** and shares the `ROAM-XXXXXXXX` code.
4. The other partner creates an account, pastes the invite code into **Join shared space**, and both stay synced live (edits made offline queue automatically and merge when back online).

> Tip: If you deploy to a public HTTPS URL (Vercel / Netlify / GitHub Pages), add that URL under **Authentication → URL Configuration** in your Supabase dashboard so email confirmation links redirect back to your app.

## Local Preview & Tests
```bash
# Run unit tests
node test.mjs

# Serve locally (required for Service Worker & ES modules)
python -m http.server 8000
```
Open `http://localhost:8000`.

## Deploy
Because Roam uses plain static HTML/CSS/JS with no build step, deploy the `Travel-Planner` folder directly:
- **Vercel:** Run `vercel` inside `Travel-Planner/` (or connect the repo with Root Directory set to `Travel-Planner` and no build command).
- **Netlify:** Drag and drop the `Travel-Planner/` folder onto Netlify Drop, or connect the repo with Publish Directory `Travel-Planner`.
- **GitHub Pages:** Push to a repo and enable **Settings → Pages → Deploy from branch** pointing to this folder (`.nojekyll` is already included).

## Install on Phone ("Add to Home Screen")
- **iOS (Safari):** Open the deployed HTTPS URL, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** Open the deployed HTTPS URL, tap the **⋮ menu** → **Install app** (or **Add to Home screen**).

Open the app once while online so the service worker caches all files for offline flights and trips abroad.
