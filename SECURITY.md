# Security report and checklist (v3)

Written in plain English. Part 1 explains what an attacker can and cannot do. Part 2 lists what I checked and fixed.
Part 3 is the checklist of settings YOU must switch on in the dashboards (I cannot do those for you). Part 4 is recovery.

## 1. How your site is protected (the big picture)
- The website is just pictures, text and code. It holds **no passwords and no secrets**. The only keys inside it (Supabase URL and "publishable" key) are meant to be public, like a shop's street address.
- Your **password is never stored in the website or in GitHub**. Supabase keeps only a scrambled (hashed) version and checks logins itself.
- The real lock is in the **database rules (Row Level Security)**. Even if a hacker opens your site's code and copies the key, the rules still say: **visitors may only READ public things, and can never add, change or delete anything**. Private items are never sent to visitors at all.
- Public sign-up is switched off, so nobody can create an account to try things.

What a visitor or hacker **can** do: read what you chose to make public (that is the point of a public diary), and try to guess your password (see "guessing" below).
What they **cannot** do: change or delete anything, see private places/photos/videos/collections, create accounts, read your email, read your password, or use your Cloudflare relay to reach other websites (fixed in v3).

**Password guessing:** Supabase limits login attempts per internet address. Protect yourself with (a) a long unique password (16+ characters, from a password manager) and (b) **two-step login**, which the site now supports: even a stolen password cannot log in or change anything without the 6-digit code from your phone.

## 2. What I checked and what I fixed

| # | Risk | Severity | Status |
|---|---|---|---|
| 1 | **Cloudflare relay was an open proxy.** A crafted address like `//other-site.com/...` made it fetch other websites on your account. | High | **Fixed** in `cloudflare/worker.js`: only your Supabase project, only 3 services, trick paths refused, optional "my website only" list. Tested. |
| 2 | **Your email leaked in the web address.** The public username was the part of your email before the @. | Medium | **Fixed.** The front page now needs no name; new accounts get random handles; optional rename SQL included. |
| 3 | **Private photos sat in a public storage bucket** at hard-to-guess addresses (anyone given the address could open it). | Medium | **Fixed.** Private photos go to a locked bucket and open only with 1-hour keys, owner only. A button moves your old private photos in. |
| 4 | **No two-step login.** | Medium | **Added** (authenticator app). Database enforces it for any account that turns it on. |
| 5 | **No browser security headers.** | Medium | **Added** `vercel.json`: Content Security Policy (blocks injected scripts/outside sites), no framing (clickjacking), no content sniffing, referrer and permission limits, HSTS. |
| 6 | A logged-in friend could edit their profile row (e.g. try to take the home page). | Low-Med | **Fixed.** Profiles can only change the title. |
| 7 | A photo/video row could point at someone else's place, or hold odd values. | Low | **Fixed.** Ownership check + format limits on new rows (video id = 11 safe characters, photo address = https, name lengths). The site also refuses malformed video ids on screen. |
| 8 | Any file type or size could be uploaded to the photo buckets. | Low | **Fixed.** Buckets accept JPEG only, 3 MB max. |
| 9 | Build tool had known vulnerabilities (Vite/esbuild; npm audit flagged 3, one rated critical). They affect only the developer's local test server, not your live site. | Low (live) | **Fixed.** Upgraded to Vite 7. `npm audit`: 0 vulnerabilities. |
| 10 | Secrets in code, unsafe HTML, `eval` | – | **Checked, none found.** No secret keys anywhere; the site never inserts raw HTML. |
| 11 | Visitors can list everything that is public (places, titles, usernames) | By design | Accepted. This is a public diary. Mark anything sensitive as Private. |
| 12 | Place search sends what you type to Photon / Open-Meteo / OpenStreetMap | Low | Accepted. Only the owner searches, only place names are sent. |

## 3. Your checklist (about 10 minutes)
**In Supabase** (supabase.com > your project):
1. SQL Editor: run `supabase-security.sql`. At the bottom it prints two checks. **Check A must show no rows.** In Check B, the `anon` rows must only say `SELECT`.
2. Authentication > Sign In / Providers: **Allow new users to sign up = OFF** (already done). Also make sure **Allow anonymous sign-ins = OFF**.
3. Authentication > Sign In / Providers > Email: set **Minimum password length to 12 or more**.
4. Authentication > URL Configuration: set **Site URL** to your Vercel address, and remove any other redirect URLs you do not recognise.
5. Advisors (left menu) > **Security Advisor**: run it. It should show no errors about "RLS disabled". Tell me if it lists anything.
6. Your own Supabase account (top right > Account): switch on two-step login for it too.
7. Change your site password to a long unique one if it is short or reused.

**In Cloudflare:** paste the new `cloudflare/worker.js`, check line 1 is your Supabase URL, and (recommended) put your site address in `ALLOWED_ORIGINS`, e.g. `['https://travel-map-chi-opal.vercel.app']`, then Deploy. Test: open `your-worker.workers.dev//example.com/x` and it must say "Not found".

**In GitHub and Vercel:** switch on two-step login for both accounts (Vercel uses your GitHub login). Keep environment variables of type Config and never paste a "secret"/"service_role" key into Vercel.

**On the site:** log in > **🔐 Security** > Turn on two-step login (scan the QR with Google/Microsoft Authenticator or Authy). Keep your phone safe; see recovery below.

## 4. Recovery
- **Locked out because of two-step login** (lost phone): Supabase > SQL Editor, run (put your email):
  `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');`
  Then log in with the password and set two-step login up again.
- **Suspect someone has your password:** change it at once (Supabase > Authentication > Users > your user > reset/send password recovery, or set a new one), turn on two-step login, check Authentication > Logs for logins you do not recognise. To end all sessions: Authentication > Users > your user > "Sign out" if shown, or change the password.
- **Site shows a blank page after the update:** the security policy may be blocking something. In GitHub delete `vercel.json`, wait one minute, and tell me what you saw.
- **If you ever see the Cloudflare relay used strangely:** its dashboard shows request counts; setting `ALLOWED_ORIGINS` stops outside use.

## 5. What I could not test here (please verify once)
I tested the website's behaviour in a real browser against a stand-in for Supabase, and the relay and policy files separately. I could **not** test your live Supabase rules, a real authenticator app, or real YouTube playback under the new security policy. After updating: (1) open the site in a private/incognito window and confirm you see only public things and no Owner tools; (2) play a YouTube video; (3) log in, upload a private photo, view it; (4) turn on two-step login, log out and in again. If any step misbehaves, tell me exactly what you see.
