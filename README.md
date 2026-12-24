# Amit travel diary: Quick Start

Full explanation of every service and every decision: see **PROJECT_GUIDE.md**.

## A. First-time setup (skip if your site is already live)
1. Supabase: create project, run `supabase.sql`, then `supabase-upgrade.sql` (SQL Editor > New snippet > paste > Run).
2. Supabase: Authentication > turn OFF "Allow new users to sign up". Add your user (Auto Confirm).
3. GitHub: new repository, upload everything in this folder.
4. Vercel: import the repository and add the environment variables from `.env.example` (type **Config**), then Deploy.
5. If the site says "Failed to fetch": your internet provider blocks supabase.co. Set up the Cloudflare relay (PROJECT_GUIDE.md, section 4).

## B. Updating an existing site to version 3 (security + new features). Nothing you uploaded is touched.
1. **Supabase** > SQL Editor > New snippet > paste all of `supabase-security.sql` > Run. (If you skipped earlier versions, run `supabase-upgrade.sql` then `supabase-upgrade-2.sql` first.)
2. **Cloudflare** > your Worker > Edit code > replace everything with `cloudflare/worker.js` (check line 1 is your Supabase URL; put your site address in `ALLOWED_ORIGINS`) > Deploy.
3. **GitHub** > your repository > Add file > Upload files. Drag in from the unzipped folder: the `src` folder, the `cloudflare` folder, `vercel.json`, `package.json`, `package-lock.json`, `supabase-security.sql`, `SECURITY.md`, `README.md`, `PROJECT_GUIDE.md`, `.env.example`. Commit.
4. Wait about a minute for Vercel to rebuild. (If the build complains about Node, Vercel > Settings > General > Node.js Version > 22.x.) Open the site, press Ctrl+Shift+R.
5. Do the checklist in **SECURITY.md**, section 3 (about 10 minutes: Supabase settings, two-step login).
6. If you see "Lock N private photos in the secure vault" under the storage bar, click it once.
7. Optional, last: rename your public handle (the commented line at the bottom of `supabase-security.sql`).

## C. Everyday use
Open site > Owner login > type a place in the search box (spelling mistakes are fine) > pick a suggestion. If it cannot be found, press the pin button next to Search and click the spot on the map > click the pin > add photos / paste YouTube links.
Press "+ New collection" (for example Sketches) to add a button in the corner of the page. Click it to upload there; visitors can open it and browse.
Tick "New uploads are private" to hide items from visitors. Use the pencil next to the title to rename your diary.
