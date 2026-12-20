# Deploy on Netlify

## Before you start
- A Supabase project dedicated to Princess Rahma, with `princess-rahma-database-setup.sql` already run (see `DATABASE.md`).
- A GitHub account. Netlify builds Next.js sites from a Git repository (dragging a zip file onto Netlify does not run the Next.js build).

## 1. Put the project in GitHub
Create a **private** repository and upload this folder's contents. `.env` files are git-ignored; never add one.

## 2. Create the Netlify site
1. Netlify -> Add new project -> Import an existing project -> GitHub -> choose the repository.
2. Netlify detects Next.js and fills the build settings from `netlify.toml` (build command `npm run build`). Leave them as they are.
3. **Before the first deploy**, open Environment variables and add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase -> Project Settings -> API -> Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the **publishable** key (or the legacy **anon** key) from the same page |
| `NEXT_PUBLIC_SITE_URL` | optional: your own domain, e.g. `https://www.yourdomain.com` |

   Do not add a database password. For online card payments only, add the three secret variables listed in `SHOP-AND-PAYMENTS.md`; leave them out if you only want cash payments.
4. Deploy.

If a build stops with a "secrets scanning" message that names the publishable key, add an environment variable `SECRETS_SCAN_SMART_DETECTION_OMIT_VALUES` whose value is that key. The key is public by design (it is sent to every visitor's browser).

## 3. Tell Supabase the website address
Supabase -> Authentication -> URL Configuration:
- **Site URL**: your Netlify address (later your own domain).
- **Redirect URLs**: add `https://YOUR-SITE/auth/callback`, and `https://*--YOUR-SITE-NAME.netlify.app/auth/callback` if you use deploy previews.

Recommended under Authentication: keep email confirmation on, set a minimum password length of 8 or more, and turn on bot protection (CAPTCHA) for sign-ups.

## 4. Make yourself the owner
Create your account on the site, then run the owner block from `DATABASE.md`.

## 5. First-run check (10 minutes)
1. Home page loads with the salon's services (not "sample" text).
2. Sign in, request an appointment with your phone number, see it under My appointments.
3. In `/admin` confirm it; open Salon details and fill in phone, address and hours; open the home page again and see them.
4. Add a service, upload a photo, see it on the Services page.
5. On a phone: open the site, use **Install** (Android Chrome) or Share -> Add to Home Screen (iPhone); try airplane mode.

## Custom domain
Netlify -> Domain management -> add your domain, then update `NEXT_PUBLIC_SITE_URL`, the Supabase Site URL and redirect URL, and redeploy.
