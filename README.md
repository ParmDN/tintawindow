# Tint A Window

Next.js 15 App Router website with React 19, TypeScript, an embedded Sanity Studio and Resend enquiry notifications. The site requires a Next.js server; it is not a static HTML export.

## Local development

Use Node.js **22.x** (`>=22 <23`) and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
# Configure .env.local privately, then:
npm run dev
```

Open http://localhost:3000 for the website and http://localhost:3000/studio for the CMS. `npm run studio:dev` starts the same development server. Never commit environment files or credentials.

```powershell
npm run build
npx next start
```

`npm run dev` and `npm run studio:dev` use `.next-dev/`. `npm run build` runs `next build` and produces `.next/`; `next start` serves that production build. These separate directories prevent production builds from deleting chunks used by the running development server. Restart the dev server after changing this configuration. The old `out/` directory is not the current build output.

## Configuration

Use `.env.example` as the configuration checklist:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Sanity project shared by the website and Studio |
| `NEXT_PUBLIC_SANITY_DATASET` | Content dataset; defaults to `production` |
| `SANITY_API_TOKEN` | Server-only access to content and restricted enquiry records |
| `RESEND_API_KEY` | Sends enquiry notification emails |
| `RESEND_FROM_EMAIL` | Verified sender address |
| `RESEND_TO_EMAIL` | Notification recipient |
| `NEXT_PUBLIC_SITE_URL` | Website origin for canonical and sitemap URLs |
| `SITE_INDEXING_ENABLED` | Set to `true` only when search indexing is intended |

Set `NEXT_PUBLIC_SITE_URL=https://www.tintawindow.co.nz` in `.env.local` and Vercel Production environment variables to keep sitemap, robots.txt, canonical and social URLs on the preferred www domain. This public URL also applies when browsing the site at `http://localhost:3000`; the local browser address stays usable. Change this value when the public domain changes; page paths are preserved. Restart the local server after editing an environment file, or redeploy after changing the production value.

When this URL uses a `www.` hostname, Next.js permanently redirects the matching non-www host to it, preserving the path and query string. Requests to localhost, preview hosts and the preferred www host are unaffected. In Vercel Domains, connect the www domain to Production and set the non-www domain to redirect to www. The DNS records must point to that project before Vercel can serve the custom domains.

Published CMS content is read at request time, bypassing the Sanity CDN. Changes appear on the next full page load; an open page does not update automatically. Local content provides fallbacks when CMS content is absent or unavailable. Existing webhook routes remain compatibility handlers and are not required for ordinary editorial updates.

Studio manages page sections, shared content, media, blog posts, services, locations and enquiries. Uploading a Media Library asset does not place it on the website; select it in a content field and publish the document. Existing section templates support content edits; new layouts require code changes.

In **Site Settings → Site Identity & SEO**, the **Schema Markup** tab accepts additional website JSON-LD as an object, an array, or an `@graph`. Paste JSON without script tags; invalid JSON is blocked, and published markup is rendered on all public pages alongside the existing page schemas. The **SEO Settings** tab includes a **Google Search Console verification code** field. Paste only the HTML verification tag's `content` value, publish, then verify the URL-prefix property in Search Console. This field verifies ownership; analytics remains under Analytics & Tracking.

Legacy hidden section links are optional references. Their targets may remain unpublished while pages use their embedded content and fixed section registry; these links must not block page publishing. Normal content references continue to require published targets.

The **Custom Code** tab in **Site Settings → Site Identity & SEO** contains **Custom Head Code** and **Custom Body Code**. Paste full HTML snippets (including script tags), then publish Site Settings and reload the website. Head snippets are placed in the public layout's head; body HTML appears immediately after the opening body tag, with body JavaScript loaded after hydration. Script IDs are generated when omitted so scripts execute once per document. JSON-LD and noscript markup are preserved. These fields do not run inside Studio. Keep a field empty to add no code.

## Enquiries and attachments

`/api/forms/quote` stores enquiries in Sanity before acknowledging success. Resend notifications run after storage, so notification failures do not discard saved enquiries. Studio groups submissions using the `Pacific/Auckland` timezone.

Notification emails use the Tint A Window colours and a responsive table layout, with contact details, a customer message, project details, photo filenames and the submission source. Reply and Call actions link to the customer; the email's Reply-To is also the customer's address. Subjects include the customer's name and city. Received times use New Zealand time, source links use `NEXT_PUBLIC_SITE_URL`, and a plain-text version accompanies the HTML.

After an accepted submission, the thank-you page renders the published confirmation copy after React hydration. Its one-use, 30-minute session receipt stores only form placement and source path. Direct visits and refreshes show neutral contact information and do not emit another conversion event. A saved enquiry and an email delivery are separate events; check Resend delivery logs when investigating a missing notification.

Quote forms support up to five JPG, PNG or WebP photos, up to 5 MiB each. Files upload in 512 KiB parts and are verified before completion. Upload capabilities expire after 30 minutes. Studio supports authenticated preview and download, and email notifications attach the original files.

Enquiries use restricted `formSubmissions.<UUID>` IDs; photo parts use `formSubmissionPhotos.<UUID>...` IDs. Preserve these protected namespaces. Customer photos must not be copied to the public editorial Media Library. Interrupted uploads remain incomplete. No automatic retention deletion is configured.

## Vercel deployment

The repository root contains the application. Use the Next.js framework preset, `npm ci` for installation and `npm run build` for the build. Leave the output directory at the framework default. Configure environment variables privately in the appropriate Vercel environments.

The Node engine in `package.json` selects Node 22.x even if the project setting selects another version. Match the project setting to Node 22.x to avoid the warning.

The 1 December 2026 install failure was caused by a missing nested `@sanity/client@7.28.0` lockfile entry. The lockfile has been regenerated without changing the declared dependency ranges. Commit `package.json` and `package-lock.json` together whenever dependencies change; use `npm install` to update the lockfile and `npm ci` to verify it.

`/robots.txt` and `/sitemap.xml` are generated by Next.js. `SITE_INDEXING_ENABLED=true` enables production crawling; Vercel preview deployments stay blocked regardless of this switch. With indexing disabled, robots blocks all crawlers and the sitemap is empty. Robots always advertises the canonical sitemap URL from `NEXT_PUBLIC_SITE_URL`.

To include a page in the sitemap, turn off **Hide from search engines** in its Sanity SEO settings and publish it. Published blog posts are included by default unless hidden. Sitemap exclusions in Site Settings are respected. Studio, API routes, thank-you, review and error pages are excluded. Pages canonicalized to another address are omitted. The previous site-wide `X-Robots-Tag` header has been scoped to Studio and API routes so it cannot override production SEO settings.

Page initial values omit the legacy hidden `sections` references. The Studio opens sections using fixed registry IDs, so a page can save its first draft before all section documents have been created or published.

## Project layout

| Path | Purpose |
| --- | --- |
| `app/(website)/` | Public pages, blog and site layout |
| `app/(admin)/` | Embedded Studio and admin layout |
| `app/api/` | Enquiry and compatibility revalidation handlers |
| `components/` | Layout, CMS, blog, form and Studio components |
| `content/` | Local page content and fallback templates |
| `lib/` | Rendering, metadata, Sanity queries and enquiry processing |
| `sanity/` | Schemas, Studio structure, defaults and registries |
| `public/` | Website images, videos, fonts, styles and browser scripts |
| `scripts/` | Migration, audit and verification utilities |
| `migration/baseline/dist-html/` | 34 historical reference documents used by migration checks |
| `migration/verify/` | Historical verification tools and retained source backups |
| `Changes/`, `changes-log.md` | Historical implementation records |

The obsolete pre-copy HTML snapshots, their two comparison scripts and the unused static-export directory helper were removed on 1 December 2026. The separate baseline HTML remains because the migration tooling still reads it. Generated `.next/`, `out/`, local caches and dependencies are ignored by Git.

## Verification

```powershell
npm ci --dry-run --ignore-scripts --no-audit --no-fund
npx tsc --noEmit
npm run test:studio-seo
npm run build
```

`npm run check`, `npm run sitemap:draft` and the parity commands are historical static-migration utilities. They require an independently supplied static export in `out/` (or a directory argument where supported); the current server build does not generate it. They are not production server checks. The live sitemap is implemented by `app/sitemap.ts`.

On the original Windows workstation, Application Control can block native SWC. If the retained Node 22 runtime and existing WASM binding are present, this session-only workaround can build without changing application dependencies:

```powershell
$taskNode22 = (Resolve-Path 'migration/verify/runtime/node_modules/node/bin/node.exe').Path
$env:PATH = "$(Split-Path $taskNode22);$env:PATH"
$env:NEXT_TEST_WASM = '1'
$env:NEXT_TEST_WASM_DIR = (Resolve-Path 'node_modules/next/wasm/@next/swc-wasm-nodejs').Path
& $taskNode22 node_modules/next/dist/bin/next build
```

These internal Next.js switches depend on the installed version and cached binding. They are not needed on Vercel. Clear the two `NEXT_TEST_WASM` environment variables when finished.
