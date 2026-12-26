# MacroLog

A calorie and macro tracker made for Indian meals. Google sign-in, per-user cloud storage, ~200-item Indian + restaurant food database (South Indian breakfasts, chutneys, Harvest Salad Co, Maiz, high-protein dishes), AI photo estimates, meals typed or spoken in Hinglish, barcode scanning for packaged foods, saved meals, the calorie-deficit bar with daily/weekly kg projections, weekly trends, an end-of-day review, and editable targets.

## How it's built

```
index.html           → page shell (no build step)
app.js / app.css     → the app itself
plan.js              → works out calories, protein, carbs, fats and fiber from a person's details (sources in the file)
privacy.html, terms.html, legal.css → policy pages
manifest.webmanifest, icons/        → home-screen app icon and metadata
vercel.json          → security headers (CSP etc.) and the /ads.txt route
api/kv.js            → read/write the signed-in user's data (Postgres), with size and rate limits
api/analyze.js       → photo → nutrition estimate (Claude vision), rate-limited per user
api/parse.js         → typed/spoken meal ("2 roti, 1 katori dal") → editable items, shares the photo limits
api/barcode.js       → barcode → nutrition from Open Food Facts (server-side, rate-limited)
vendor/zxing.min.js  → barcode decoder for browsers without BarcodeDetector (ZXing 0.23.0, Apache-2.0, loaded only when scanning)
api/account.js       → export (GET) or delete (DELETE) the signed-in user's data
api/config.js        → public settings for the page (AdSense IDs)
api/ads-txt.js       → serves /ads.txt from ADSENSE_CLIENT
lib/db.js, lib/http.js, lib/ratelimit.js → shared database, error and rate-limit helpers
lib/track.js         → records sign-ups, active days and AI/barcode usage for the stats page
api/admin/stats.js   → owner-only numbers for /stats (404 for everyone else)
stats/               → the /stats page (no data in it; it asks api/admin/stats)
api/auth/login.js    → start Google sign-in
api/auth/callback.js → finish Google sign-in, set session cookie
api/auth/logout.js   → sign out
api/auth/me.js       → who am I
lib/session.js       → signed-cookie sessions shared by the functions
```

Each user's data lives under their own key in one Postgres table. Sessions are HMAC-signed cookies (no session table needed).

---

## Deploy (about 15 minutes, all free tiers)

### 1. Get the code on GitHub and Vercel
- github.com → **New repository** → **uploading an existing file** → drag this whole folder in → commit.
- vercel.com → **Add New… → Project** → import the repo → **Deploy**. No build settings to change.
- Note your URL, e.g. `https://macrolog.vercel.app`.

### 2. Add the database
Project → **Storage** → **Create Database** → **Neon (Postgres)** → connect to this project. Vercel injects `DATABASE_URL` automatically. Tables create themselves on first use.

### 3. Create a Google sign-in client (about 5 min)
1. Go to **console.cloud.google.com** → create a project (any name).
2. **APIs & Services → OAuth consent screen** → *External* → fill in app name + your email → Save. Then click **Publish app** so anyone can sign in (the basic email/profile scopes don't need Google's review). If you leave it in *Testing*, only people you add as "test users" can sign in.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → *Web application*.
   - **Authorized redirect URI:** `https://YOUR-APP.vercel.app/api/auth/callback` (use your real URL).
4. Copy the **Client ID** and **Client secret**.

### 4. Set environment variables
Project → **Settings → Environment Variables**. Add:

| Variable | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | from step 3 |
| `GOOGLE_CLIENT_SECRET` | from step 3 |
| `SESSION_SECRET` | any long random string (32+ chars). On a Mac: `openssl rand -hex 32` |
| `OWNER_EMAIL` | **your** Google email — carries your existing data over on first sign-in |
| `ANTHROPIC_API_KEY` | for photo estimates — from console.anthropic.com (see below) |
| `ALLOWED_EMAILS` | *optional* — comma-separated list; if set, only these addresses can sign in |
| `ANALYZE_MODEL` | *optional* — defaults to `claude-sonnet-5-5` |
| `PARSE_MODEL` | *optional* — model for typed meals, defaults to `ANALYZE_MODEL` |
| `ANALYZE_PER_MINUTE` | *optional* — AI estimates (photos + typed meals together) per user per minute, default `5` |
| `ANALYZE_PER_DAY` | *optional* — AI estimates (photos + typed meals together) per user per day, default `25` |
| `BARCODE_PER_MINUTE` / `BARCODE_PER_DAY` | *optional* — barcode lookups per user, defaults `20` / `200` |
| `ADSENSE_CLIENT` | *optional* — your AdSense publisher ID, e.g. `ca-pub-1234567890123456`. Turns on the banner and `/ads.txt` |
| `ADSENSE_SLOT` | *optional* — the ad unit ID (digits only) for the banner, from AdSense → Ads → By ad unit |

Then **Deployments → latest → ⋯ → Redeploy** so the variables take effect. (The old `APP_PASSCODE` is no longer used and can be deleted.)

### 5. Open it and sign in
Visit your URL → **Continue with Google**. On iPhone: Safari → **Share → Add to Home Screen** for the full-screen app.

Share the same URL with anyone you want to use it — they sign in with their own Google account and get their own private log.

---

## How targets are worked out
Setup asks for goal, sex, age, height, weight and activity, and nothing about nutrition. `plan.js` does the rest:
- **Calories:** Mifflin-St Jeor resting burn × activity, minus or plus a daily amount for the goal. Never under 1,200 (women) or 1,500 (men), never faster than 1% of body weight a week, and no cut at all for someone under BMI 18.5.
- **Protein:** 1.0 to 1.8 g per kg depending on goal and activity, at least 1.2 from age 65, counting weight only up to BMI 30, and at most 35% of calories.
- **Fats** about 27% of calories, **carbs** the rest, **fiber** 14 g per 1,000 kcal.

People can change calories and protein on the plan screen or in **Profile → Daily targets**. Their own protein choice is kept when targets are worked out again. Existing targets never change until the person saves new ones. Published sources for every figure are listed at the top of `plan.js`; tests are in `test/plan.test.mjs`.

## Photo estimates
In **Add → Photo**, take or choose a picture. It's sent to Claude's vision model, which returns a name, portion, calories and macros that pre-fill the form. Add a hint ("2 idlis with coconut chutney") to sharpen it, and **edit every value before saving**. A photo can't see hidden oil or exact portions, so treat it as a strong starting point, not a measurement. Each analysis costs a fraction of a rupee on your Anthropic account.

## Type or say a meal
In **Add → Describe**, type or say what you ate the way you'd say it: "2 roti, 1 katori dal, paneer sabzi". Claude splits it into items with Indian portions (katori, roti, bowl, glass, piece), and you can change the amount, name or macros of each before adding. Voice uses the browser's own speech recognition (Chrome, Edge, Safari); other browsers just type. Typed meals count toward the same per-user daily limit as photos.

## Barcode scan
In **Add → Scan**, point the phone camera at a packet. Chrome on Android uses its built-in barcode reader; other browsers load the bundled ZXing decoder. The number is looked up in Open Food Facts through `/api/barcode`, so the page itself only talks to its own domain. If a product is missing or has no nutrition, the person types it once from the pack and it's saved to their account for next time. The camera needs `camera=(self)` in `Permissions-Policy` (set in `vercel.json`).

## Saved meals
Save a group of foods (your usual lunch, a home recipe) from **Describe** or with **Save as a meal** under any meal on Today. Saved meals show in Quick add and at the top of Search, log in one tap, and can be edited or deleted under **Profile → Saved meals**.

## Ads (Google AdSense)
1. Sign up at adsense.google.com with your Google account and add your site's domain.
2. Create a **Display ad** unit (horizontal), copy its **data-ad-slot** number.
3. Set `ADSENSE_CLIENT` and `ADSENSE_SLOT` in Vercel and redeploy. `/ads.txt` is generated from `ADSENSE_CLIENT`.
4. In AdSense → **Privacy & messaging**, turn on the consent message for EEA/UK visitors.
5. Fill in the `[your name]` and `[contact email]` placeholders in `privacy.html` and `terms.html`.

Until both IDs are set, no ad code loads at all.

## Stats: who signed up and how they use it
Open **Profile → Stats: sign-ups and usage** (only shown to you), or go to `/stats` while signed in with your owner account. It shows:
- **Sign-ups:** total, today, this week, per day, and a searchable list with each person's name, email, joined date and last activity (download as CSV).
- **Active people:** today, last 7 days, last 30 days, and per day.
- **AI and barcode use:** photo scans and typed/spoken meals per day (each is one Claude call, so this tracks your Anthropic cost), and barcode lookups.
- **Foods logged** per day and in total.

Only the account whose email equals **`OWNER_EMAIL`** can open it; the server answers everyone else with "not found". If `OWNER_EMAIL` isn't set, nobody can.

The data lives in two tables that create themselves: `users` (one row per person: Google ID, email, name, picture, first and last seen, sign-in count) and `usage_daily` (per person per day: `active`, `ai`, `photo`, `barcode`). People who used the app before this existed are filled in from their saved data the first time you open the page; their email appears once they next open the app. App opens and scan counts start from the day this was deployed. Deleting an account removes the person from both tables.

To run the tests against a local Postgres: `npm install --no-save pg` then `PG_TEST_URL=postgres://postgres@localhost:5432/postgres node --test test/*.test.mjs`.

## Your data & access
- Stored in Postgres (Neon), one row per key per user. Browse it via **Storage → Open in Neon**.
- Signing in with **`OWNER_EMAIL`** for the first time copies everything logged under the old passcode version into your account. Set it *before* your first sign-in.
- **`ALLOWED_EMAILS`** empty → anyone with a Google account can use the app. Set it to lock it down.
- Sessions last 30 days; **Sign out**, **Export my data** and **Delete my account** are on the Targets tab.
- Works best online. If the server can't be reached the app shows the last copy saved on that device.

## Common snags
- **"redirect_uri_mismatch"** from Google → the redirect URI in Google Cloud must exactly equal `https://YOUR-APP.vercel.app/api/auth/callback`.
- **"Access blocked / app not verified"** → publish the OAuth consent screen (step 3.2) or add the person as a test user.
- **Photo tab says not set up** → `ANTHROPIC_API_KEY` is missing; add it and redeploy.
- **Signed in but no history** → `OWNER_EMAIL` didn't match the Google account you used (case-insensitive, but must be the same address).

## Local development (optional)
```bash
npm install
# .env with DATABASE_URL, SESSION_SECRET, GOOGLE_CLIENT_ID/SECRET, ANTHROPIC_API_KEY
# add http://localhost:3000/api/auth/callback as a second redirect URI in Google Cloud
npx vercel dev
```
