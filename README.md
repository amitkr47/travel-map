# Amit travel diary: Quick Start

Full explanation of every service and every decision: see **PROJECT_GUIDE.md**.

## A. First-time setup (skip if your site is already live)
1. Supabase: create project, run `supabase.sql`, then `supabase-upgrade.sql` (SQL Editor > New snippet > paste > Run).
2. Supabase: Authentication > turn OFF "Allow new users to sign up". Add your user (Auto Confirm).
3. GitHub: new repository, upload everything in this folder.
4. Vercel: import the repository and add the environment variables from `.env.example` (type **Config**), then Deploy.
5. If the site says "Failed to fetch": your internet provider blocks supabase.co. Set up the Cloudflare relay (PROJECT_GUIDE.md, section 4).

## B. Updating an existing site to this version (nothing already uploaded is touched)
1. Supabase > SQL Editor > New snippet > paste all of `supabase-upgrade-2.sql` > Run. It only ADDS things.
   (If you never ran `supabase-upgrade.sql`, run that one first.)
2. GitHub > your repository > Add file > Upload files. Drag in the `src` folder, `supabase-upgrade-2.sql`, `README.md`, `PROJECT_GUIDE.md` and `package.json` from the unzipped folder, then Commit.
   (Optional tidy-up: on GitHub open `src/components/LinksBar.jsx` > bin icon > Commit. The site no longer uses it.)
3. Wait about a minute: Vercel rebuilds by itself. Open your site and press Ctrl+Shift+R.

## C. Everyday use
Open site > Owner login > type a place in the search box (spelling mistakes are fine) > pick a suggestion > click the pin > add photos / paste YouTube links.
Press "+ New collection" (for example Sketches) to add a button in the corner of the page. Click it to upload there; visitors can open it and browse.
Tick "New uploads are private" to hide items from visitors. Use the pencil next to the title to rename your diary.
