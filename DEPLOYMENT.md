# Portfolio publishing

The public routes return the existing React layout as HTML. The browser takes over navigation, themes and the editor. The public feed includes only published projects. Project URLs use numeric IDs, with /projects/yut reserved for the 윷 post. The sitemap uses https://dongjae.xyz.

Use Node 22.13 or newer. Run `npm ci`, `npm run build`, `CI=true npm test -- --runInBand` and `npm run test:server`. The build produces HTML in build/ and the shared renderer and sanitizer bundles in server/. Netlify runs the server tests with Node’s require(ESM) support disabled to match the function runtime. Run the build again after editing the React tree or public template.

## Current Netlify deployment

Netlify builds main using netlify.toml. A Function reads the existing database, serves fresh project pages and signs short-lived uploads to the existing R2 bucket. The 윷 article is maintained in src/yut.json and public/yut/ in this phase. The deployment includes the article even when the database is unavailable.

- Set **ADMIN_PASSWORD** to a new, long, random password in the Functions environment. The old browser-side password no longer grants access. Without a new password admin requests return 401.
- Make SUPABASE_URL, SUPABASE_ANON_KEY, R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_PUBLIC_URL, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY available to Functions. The adapter also accepts the prior REACT_APP_ names for those settings. There is no need to put new secrets in frontend variables.
- Rotate the previous R2 credentials because earlier frontend builds could expose them. Keep write access scoped to the existing bucket and allow PUT from the site origin in R2 CORS. Review the old Supabase table policies. If the anon role can write or read drafts, restrict it and use a server-only key with the necessary table permissions in the Function. Never use the old password as the new admin secret.
- During a Supabase pause the repository post remains available. Other database-backed entries need the old service until cutover. Avoid making edits during the final export.

## Cloudflare Worker, D1 and R2

The Worker uses the DB, MEDIA and ASSETS bindings. It does not contact Netlify or Supabase. Keep the old public R2 hostname serving the existing objects. New uploads use the same bucket through /media/. Check any external media links in older posts before retiring other storage.

For an isolated local run use an empty local database, set a throwaway ADMIN_PASSWORD in .dev.vars, then run

```sh
npm run build
npx wrangler d1 migrations apply DB --local
npm run export -- --seed-only
npx wrangler d1 execute DB --local --file .migration/seed.sql
npx wrangler dev --local
```

For the production move

1. Sign in with `npx wrangler login` and check the account with `npx wrangler whoami`. The `dongjae-portfolio` Worker configuration already targets the `portfolio` D1 database and the existing `portfolio` R2 bucket. The dashboard created the initial tables and indexes. Run the first migration to record it in Wrangler's migration history. It leaves existing tables and indexes intact. Verify their definitions match `migrations/0001_portfolio.sql` and both tables are empty before importing. Stop if they differ or contain data.
2. Run `scripts/supabase-export.sql` in the Supabase SQL Editor, download the single result row as JSON outside the repo, then run `npm run export -- /private/path/to/export.json`. Alternatively run `npm run export` in a private environment with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. The script reads both tables including drafts, checks IDs and produces .migration/backup.json and .migration/import.sql. These contain private data. Keep them out of Git and the assets directory. The import includes the 윷 article. Do not run the seed-only import alongside it. Use a fresh export directory on retries.
3. Import once. The SQL uses INSERT and fails on conflicts. Check row counts including drafts, titles, flairs, captions and representative media against the backup. Expect one extra published project for 윷. Any individual statement over the D1 limit stops export for review.
4. Set a fresh secret and deploy to the Worker preview hostname. Test /projects/yut, a pre-existing project, /gallery, /sitemap.xml, draft privacy and an admin edit. The 윷 post is editable through D1 after import.
5. Attach the production domain only after verification. Keep Netlify and the original database intact for rollback until the new domain, uploads and existing media work. If necessary restore the original domain routing and reconcile edits made since export.

```sh
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 execute DB --remote --command "SELECT name, sql FROM sqlite_schema WHERE tbl_name IN ('projects','gallery')"
npx wrangler d1 execute DB --remote --command "SELECT (SELECT count(*) FROM projects) AS projects, (SELECT count(*) FROM gallery) AS gallery"

# Only after checking the schema and both zero counts above
npx wrangler d1 execute DB --remote --file .migration/import.sql
npx wrangler d1 execute DB --remote --command "SELECT status, count(*) FROM projects GROUP BY status"
npx wrangler d1 execute DB --remote --command "SELECT count(*) FROM gallery"
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```
