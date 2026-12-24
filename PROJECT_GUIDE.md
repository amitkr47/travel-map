# Amit travel diary: Complete Project Guide

Last updated: 24 Dec 2026 (version 3). Security details: SECURITY.md. Two parts:
- **Part A** is for you, in plain English: what each service is, why we use it, and what we did.
- **Part B** is for any AI assistant (ChatGPT, Copilot, Gemini, Claude...). Give it this whole file plus the project folder and it can continue the work.

---------------------------------------------------------------------

# PART A: Plain-English walkthrough

## 1. What we built
A personal travel website. The front page is a map of India with state borders. Every place you visited is a glowing pin with its name.
Click a pin: the map flies there and a panel opens with your photos and videos. Photos open full screen, YouTube videos play in a pop-up. Everything stays on ONE page.
You log in (only you can), search a place, upload photos or paste YouTube links. Visitors with your link can only look.
A World map is included for international trips. Friends can get their own separate diary.

## 2. The four services and what each one does
Think of the website like a shop:

| Service | Shop comparison | What it does for us | Cost |
|---|---|---|---|
| **GitHub** | The notebook where the recipe (code) is kept | Stores all the code files. Every change you commit here is saved with history. | Free |
| **Vercel** | The shop building that is always open | Takes the code from GitHub, builds it, and serves the website 24/7 at your address. It rebuilds automatically each time GitHub changes. | Free (Hobby plan) |
| **Supabase** | The shop's cupboard and the doorman | **Database** (places, photo records, links, titles), **login** (who is the owner), **file storage** (the photos themselves), and the **privacy rules** (visitors cannot see private items). | Free: 1 GB photos, 5 GB downloads/month |
| **Cloudflare** | A delivery van that avoids a blocked road | A tiny relay ("Worker") because some Indian internet providers block `supabase.co`. The site talks to Cloudflare, Cloudflare talks to Supabase. | Free: 100,000 requests/day |

Also used, no account needed by visitors:
- **YouTube**: stores and streams your videos (so they use none of your storage). We embed them.
- **Photon / OpenStreetMap**: free place search that forgives spelling mistakes.
- **Map data**: India state borders (from India district data merged into states) and world countries (the `world-atlas` package), stored inside the code, so no map service is needed.

How they connect:
```
Visitor's browser --> Vercel (the website pages)
        |
        +--> Cloudflare relay --> Supabase (database, login, photos)
        +--> YouTube (videos)      +--> Photon search (only when you add a place)
```

## 3. What we did, step by step (history)
1. Planned: free, 24/7, one page, map with pins, login for you, view-only for others, friends get own diaries.
2. Wrote the code (React + Vite) and tested it in a browser here.
3. **Supabase**: created a project, ran `supabase.sql` (tables: profiles, places, media; privacy rules; photo bucket), turned off public sign-ups, created your login.
4. **GitHub**: created repository `travel-map` and uploaded the code.
5. **Vercel**: imported the repository, added three settings (environment variables), deployed.
6. Problems solved on the way:
   - *"Failed to fetch"*: first the URL had `/rest/v1/` at the end (must not), then it turned out the internet provider blocks `supabase.co`. Fix: the Cloudflare relay (section 4).
   - *Variable saved as "Secret"*: Vercel cannot show Secrets to the website. They must be type **Config**. (The warning about `VITE_` is normal and harmless here.)
   - *"No journal here"*: the database needed permissions (`grant ... to anon`) and your profile row. Fixed with SQL.
   - Supabase renamed the "anon" key to **Publishable key** (`sb_publishable_...`). It works the same.
7. Version 2 (this version): state names, show/hide password, pin names, free zoom and pan (also while a place is open), smarter search, storage meter, private items, collections (Sketches, Animals...), World map, editable title, swipe and arrow keys in the viewer, tidier messages on phones.

## 4. Cloudflare relay (only if "Failed to fetch" appears)
1. Sign up free at dash.cloudflare.com > Workers & Pages > Create > Hello World > name `travel-proxy` > Deploy > Edit code.
2. Replace everything with the contents of `cloudflare/worker.js` (check the first line is your Supabase Project URL). Deploy.
3. Copy the address (`https://travel-proxy.xxx.workers.dev`). Test: open it with `/rest/v1/` at the end; a short "no API key" message means it works.
4. Vercel > Settings > Environment Variables: set `VITE_SUPABASE_URL` to that worker address (no `/` at the end, type Config). Deployments > Redeploy.

## 5. Your questions answered

**Storage and how to get more.** Photos live in Supabase: **1 GB free**. The site compresses every photo (max 1600 pixels, about 250 KB), so roughly 3,500 to 4,000 photos fit. Videos are on YouTube and use nothing. The bar under your title (when logged in) shows used / total.
Also note: free Supabase allows 5 GB of photo downloads per month (about 15,000+ photo views).
Ways to get more space, cheapest first:
1. Compress harder: in `src/config.js` set `maxSize: 1280` and `quality: 0.72` (about 2x more photos). Existing photos are not changed.
2. Supabase **Pro**: $25/month, 100 GB storage, 250 GB downloads, no auto-pause. Then set `VITE_STORAGE_LIMIT_GB=100` in Vercel so the meter matches.
3. **Cloudflare R2**: 10 GB free, then $0.015 per GB per month, no download fees. Needs an extra code change (uploads through a Worker). Ask an AI/me to add it when you need it.
Prices checked on supabase.com and cloudflare.com in Dec 2026; they can change.

**Private photos, videos and places.** In a place panel, tick "New uploads are private" before uploading, or press "Make private" under any item, or "Make this whole place private". Private items show a lock for you. Visitors never receive them: the database itself refuses (this is enforced by Supabase, not just hidden on screen). Private photos are kept in a locked storage area and shown only to you through short-lived keys, so even a copied address stops working. (Old private photos are moved in with one click on the "Lock private photos" banner.)

**YouTube: public or private?** Use **Unlisted** (best) or **Public**. Unlisted videos play inside your site and do not show on your YouTube channel or search. **Private** YouTube videos will NOT play on the site (YouTube blocks embedding them). Also keep "Allow embedding" ON in YouTube Studio. If you want a video hidden from website visitors, use the site's own "Make private" button instead.

**Nothing already uploaded is touched.** `supabase-upgrade.sql` only adds columns and tables; it deletes nothing. The code update does not change data. Old photos and videos keep working and appear as public.

**Search with spelling mistakes.** Type 3+ letters; suggestions appear. If nothing matches, the site retries with shorter versions of what you typed and says "closest matches".

**Collections (Sketches, Animals, Pictures...).** Under the title there is a row of small buttons, one per collection. Logged in, press "+ New collection", type a name (for example "Sketches") and it appears in the corner of the page. Click it to open its gallery: you can add photos and YouTube videos, mark items or the whole collection private, rename it or delete it. Visitors see the same buttons and can open and browse them, but cannot change anything. Private collections and private items are invisible to visitors. Up to 12 collections (`maxCollections` in `src/config.js`).

**Search box (how it finds places).** Type 3+ letters. Suggestions from a built-in list of about 130 popular Indian travel places appear instantly and forgive spelling and old names (Bangalore = Bengaluru, "Chickmanglore" finds Chikmagalur). At the same time two free live services (Photon and Open-Meteo) add results within a second or two, including buildings like "Central Secretariat of Hyderabad" (it also tries shorter versions of what you typed). If nothing matches, it asks a third service (OpenStreetMap). Still not found? Press the **pin button next to Search**, click the exact spot on the map, and type a name. Nothing happens for an empty box, and late answers for text you already changed are ignored. To add more instant places, add a line to `src/data/places.js`.

**Changing things later.** Edit a file on GitHub (pencil icon) > Commit > Vercel updates in about a minute. Colours are at the top of `src/styles.css`; settings in `src/config.js`.

## 6. Accounts you now own (keep these safe)
GitHub (code), Vercel (website, signed in with GitHub), Supabase (data, photos, logins), Cloudflare (relay), your YouTube. Passwords: write them down somewhere safe. Supabase free projects pause after 7 days with no activity; opening the site occasionally prevents that (if paused: Supabase dashboard > Restore project).

---------------------------------------------------------------------

# PART B: AI HANDOFF (give this section and the repo to another AI)

## Project summary
Single-page travel diary. React 18 + Vite 5 static SPA, hosted on Vercel from a GitHub repo. Backend is Supabase (Postgres + Auth + Storage), accessed directly from the browser with the publishable (anon) key and protected by Row Level Security. A Cloudflare Worker proxies Supabase because Indian ISPs block `*.supabase.co`. Videos are YouTube embeds. No server code of our own.
Owner: Amit Kumar (login email `amitkr47.kumar@gmail.com`, username `amitkr47.kumar`).

## Environment variables (Vercel, type Config, Production)
- `VITE_SUPABASE_URL`: Supabase project URL OR the Cloudflare worker URL (no trailing slash, never `/rest/v1`)
- `VITE_SUPABASE_ANON_KEY`: `sb_publishable_...` (legacy `anon` JWT also works)
- `VITE_DEFAULT_USERNAME`: `amitkr47.kumar` (profile shown at `/`)
- optional `VITE_SITE_TITLE`, `VITE_STORAGE_LIMIT_GB` (default 1)
Vite bakes these in at build time: after changing, **redeploy**.

## Routing
No router. No hash = the home diary (profile with `is_home = true`; databases without that column fall back to `VITE_DEFAULT_USERNAME`). `/#handle` shows another user's diary (handle = `profiles.username`, no longer derived from the email). After login the hash is cleared (home) or set to the user's handle.

## File map
```
index.html, vite.config.js, package.json
supabase.sql            initial schema (run once, already applied)
supabase-upgrade.sql    v2 additions, idempotent, additive only
supabase-upgrade-2.sql  v2.1: collections, run after the first upgrade, additive only
cloudflare/worker.js    relay to Supabase
tools/build-india-map.mjs  regenerates src/data/india-states.json (devDependencies only)
src/main.jsx            entry
src/App.jsx             state, data loading, all owner actions (upload, privacy, links, title), layout
src/config.js           site title, storage limit, photo compression, max links
src/lib.js              supabase client, helpers (ytId, compress, cleanUrl); search: localSearch (sound-alike skeleton + edit distance) + Photon + Open-Meteo in parallel with 6 s timeouts, Nominatim only as fallback/explicit Search (1 req/s policy), query variants, ranking, dedupe, session cache
src/geo.js              builds India (Mercator, states) and World (NaturalEarth, countries; India drawn from state data) scenes
src/data/places.js     ~130 popular places with alternate spellings, for instant fuzzy suggestions (edit to add more)
src/data/india-states.json  36 state/UT polygons, simplified (~70 KB)
src/components/MapView.jsx  d3-zoom pan/zoom/pinch, click-to-drop-pin mode (screen point -> lon/lat via projection.invert), flyTo(pin) honouring panel insets, pin label collision avoidance, state/country labels by projected area x zoom^2
src/components/Panel.jsx    panel for ONE place or ONE collection (right on desktop, bottom sheet on phones, minimisable), uploads, per-item private/delete, rename collection
src/components/Viewer.jsx   fullscreen photo/video viewer; arrows, keyboard Left/Right, swipe; YouTube IFrame API, closes when video ends
src/components/CollectionsBar.jsx (collection buttons in the bottom-right corner + create), SearchBox.jsx (instant local suggestions, then live results; stale-answer-safe; pin-on-map button), Toast.jsx, Login.jsx (show/hide password)
src/styles.css          all CSS (variables at top)
```

## Database (Postgres, schema `public`)
- `profiles(id uuid pk -> auth.users, username text unique, title text)`; trigger `handle_new_user` creates a row (username = lower(email prefix)) for every new auth user.
- `places(id, user_id -> profiles, name, lat, lon, is_private bool, created_at)`
- `collections(id, user_id, name, sort, is_private, created_at)`: named galleries shown as buttons on the front page.
- `media(id, user_id, place_id (nullable) -> places on delete cascade, collection_id (nullable) -> collections on delete cascade; check: one of the two is set, kind 'photo'|'video', url, path, is_private bool, size_bytes bigint, created_at)`; for videos `url` holds the 11-char YouTube id; for photos `url` is the public storage URL and `path` the storage object path `userId/placeId/uuid.jpg`.
- `links(...)`: legacy table from v2.0 (external link buttons). No longer used by the site; left in place, safe to ignore.
- Function `project_storage_used()` (security definer) returns sum of `media.size_bytes` for the storage meter.
- Storage bucket `memories` (public read); insert/delete policies only for files under the user's own `auth.uid()` folder.

## Security model (RLS)
- Everyone: select profiles; select places and collections where `not is_private`; select media where `not is_private` AND its place or collection is visible.
- Owner (`auth.uid() = user_id`): full control of own places, collections, media; update own profile.
- Public sign-ups are disabled in Supabase; new users are added by the owner in the dashboard.
- Table grants: `anon, authenticated` select; `authenticated` insert/update/delete on places, media, collections; update on profiles. (Newer Supabase projects do not grant these automatically.)
- Private photos live in the NON-public bucket `private-memories` and are shown through 1-hour signed URLs (re-signed on load and every 40 min). Toggling privacy moves the file between buckets (download, upload, update row, remove old). Photos inside a private place/collection stay in their bucket; their rows are hidden by RLS.

## Behaviour requirements (all implemented and browser-tested)
Faint state names with borders; pin names; free zoom/pan (wheel, pinch, buttons) also with panel open; clicking another pin while a panel is open switches place; fuzzy place search with suggestions; world map mode (places outside India shown only there, auto-switches when adding one); storage meter for the owner; private items/places; editable title; collections (owner creates named galleries, visitors browse them); data reloads on login/logout so private items appear/disappear without a refresh; Esc closes layers; keyboard/swipe navigation in viewer; toasts sit above the search box and dismiss by tap/swipe/timeout; password show/hide.

## Testing
Browser test used Playwright against an esbuild bundle with `@supabase/supabase-js` aliased to an in-memory mock that mimics the RLS rules (61 checks, desktop and mobile touch emulation). `npm run build` must pass. The mock cannot prove real RLS or real YouTube playback; verify those on the live site.

## Gotchas
- `Failed to fetch` = network-level (ISP block, wrong URL). `Invalid API key` = wrong key variable.
- Env var type must be **Config** (Secrets are hidden from the build).
- Photon, Open-Meteo and Nominatim are public free services: keep requests debounced (350 ms). Photon can be slow from India, which is why the instant local list exists. Nominatim: at most 1 request per second, no autocomplete.
- d3 needs clockwise outer rings: `tools/build-india-map.mjs` rewinds them.
- India state shapes follow the Government of India depiction; world view draws India from the same data.

## Backlog ideas
R2 storage for photos; private bucket with signed URLs; drag-to-reorder photos and links; captions/dates per photo; trip timeline; delete account/friend management screen; PWA install.

## Changelog
- v2.2 (23 Dec 2026): faster and smarter search (instant local list, parallel sources, buildings allowed, pin-on-map fallback); Log out/Owner login moved to top-right; collections moved to bottom-right (a strip above the search box on phones); on phones the India/World switch, login and collection buttons stay visible while a collection is open; shorter bottom sheet (46% of screen).
- v2.1 (22 Dec 2026): link buttons replaced by collections (`supabase-upgrade-2.sql`); search no longer fires for empty/short input or shows stale results and ignores railways/shops; private items now appear right after login.
- v1 (20 Dec 2026): India outline map, pins, panel, photo/video viewer, login, upload with compression, friends via `/#name`.
- v2 (21 Dec 2026): everything listed in "Behaviour requirements", `supabase-upgrade.sql`, split into components, real state/world data, this guide.


## v3 additions (24 Dec 2026)
- **Security**: see SECURITY.md. New files: `supabase-security.sql`, `vercel.json` (CSP + headers), hardened `cloudflare/worker.js`, `src/components/Security.jsx` (TOTP two-step login), Login two-step code step. DB: `profiles.is_home`, `media.bucket`, bucket `private-memories` (private, JPEG, 3 MB), `mfa_ok()` + restrictive write policies (inert until a user enrolls), column grant `update(title)` on profiles, check constraints (NOT VALID, new rows only), ownership check on media inserts, random handles for new users.
- **Front page by flag, not by name**: `load()` queries `is_home = true` first.
- **Pin entrance animation**: pins drop in one after another (`.pinin`, delay per pin, disabled for reduced-motion).
- **Warm paper theme**: CSS variables on `:root[data-theme=paper]`; toggle button top-right; choice saved in localStorage.
- **Slideshow** (`src/components/Slideshow.jsx`): bottom-left card inside the dock, plays photos place by place then collections, `CONFIG.slideSeconds` (3 s) per photo, gentle Ken Burns zoom, pause/prev/next/close, glides the map to each place without touching pins; hidden while a panel is open.
- **Visited states**: states containing a pin are shaded; header shows "N of 36 states" (`statesVisited()` in `geo.js`, d3 `geoContains`).
- Tests: Playwright suites (132 checks) incl. CSP smoke test with the real `vercel.json` policy.
- Not built yet (ideas): captions and dates per photo, cover-photo thumbnails on pins, trip timeline.

## Changelog (continued)
- v3 (24 Dec 2026): security hardening, private vault, two-step login, pin animation, warm paper theme, slideshow, visited-state shading.
