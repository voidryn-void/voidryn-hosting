# VOIDRYN HOSTING — Public Multi-User Starter

A GitHub-ready, free-tier-first hosting control panel starter.

## What is actually integrated

- **Supabase Auth**: email/password registration and login.
- **Supabase Postgres**: per-user project records protected by Row Level Security (RLS).
- **Cloudflare Worker API**: validates Supabase access tokens and provides protected project CRUD endpoints.
- **GitHub Pages workflow**: a user can deploy a static website from their own GitHub repository.
- **Runtime tracking**: Python/Node.js/Bot projects can be registered and tracked, but this starter does **not** execute arbitrary user code itself.

## Important limits

GitHub Pages hosts static sites (HTML/CSS/JS). Cloudflare Workers are serverless request handlers, not persistent Python/Node.js processes. Free-tier providers can sleep, cap usage, or change their terms. Therefore this project does not promise unlimited or guaranteed 24/7 bot/process hosting.

For Python, Node.js, and bot runtimes, connect a separate execution provider and keep its API credentials only as server-side secrets. Do not let public users submit arbitrary shell commands to your Worker or share one privileged provider token without quotas, isolation, abuse controls, and spending limits.

## 1. Create Supabase project

1. Create a project at https://supabase.com/
2. Open **Project Settings → API**.
3. Copy the Project URL and the `anon` / publishable key.
4. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.

## 2. Configure the frontend

Edit `public/config.js`:

```js
window.VOIDRYN_CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
  API_BASE_URL: "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev"
};
```

The Supabase anon key is designed to be public when RLS is correctly enabled. Never put a Supabase `service_role` key, GitHub token, Cloudflare API token, or runtime-provider secret in `public/`.

## 3. Deploy the Worker API

Install Node.js and Wrangler on a computer:

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler deploy
```

When prompted, enter the same Supabase URL and anon key. The Worker validates each user token by calling Supabase Auth.

## 4. Publish the dashboard on GitHub Pages

1. Create a public GitHub repository named `voidryn-hosting`.
2. Upload the contents of this folder to the repository root.
3. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the source.
4. The included workflow publishes the `public/` folder.
5. Open the Pages URL and register a user.

## 5. How users deploy a static website

Each user creates a separate GitHub repository for their website, adds their site files, and adds a workflow similar to `examples/user-static-site.yml` (copy the file into their repository at `.github/workflows/pages.yml`). They enable GitHub Pages using GitHub Actions. The user then adds their repository URL in the VOIDRYN dashboard to track it.

This starter records and tracks repository links; it does not silently gain access to users' GitHub accounts or deploy private repositories. A future GitHub App/OAuth integration should use least-privilege permissions and a secure server-side token vault.

## 6. Python / Node.js / bot hosting

The dashboard lets users register these project types and stores their metadata. Actual execution requires a separate runtime provider. Add one only after you have:
- provider API integration stored as Worker secrets,
- per-user CPU/RAM/time/storage quotas,
- isolated containers or equivalent sandboxing,
- log and network limits,
- abuse reporting and moderation,
- hard spending caps and a shutdown path.

Do not expose provider credentials in browser code. Do not offer unrestricted shell access.

## Security checklist before inviting the public

- Enable Supabase email confirmation and configure allowed redirect URLs.
- Keep RLS enabled. Do not disable the policies in `supabase/schema.sql`.
- Keep all privileged secrets server-side.
- Add rate limiting / CAPTCHA before public launch.
- Add Terms, Privacy Policy, acceptable-use rules, and a report-abuse contact.
- Restrict file sizes and accepted file types if adding uploads.
- Review and moderate public projects.
- Set provider spending alerts and strict quotas.

## Project structure

- `public/` — responsive dashboard frontend
- `worker/` — Cloudflare Worker API
- `supabase/schema.sql` — database tables and RLS
- `.github/workflows/pages.yml` — deploys dashboard to GitHub Pages
- `examples/user-static-site.yml` — sample workflow for a user's static site
