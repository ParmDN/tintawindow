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

`npm run build` runs `next build` and produces `.next/`. `next start` serves the production build. The old `out/` directory is not the current build output.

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

Published CMS content is read at request time, bypassing the Sanity CDN. Changes appear on the next full page load; an open page does not update automatically. Local content provides fallbacks when CMS content is absent or unavailable. Existing webhook routes remain compatibility handlers and are not required for ordinary editorial updates.

Studio manages page sections, shared content, media, blog posts, services, locations and enquiries. Uploading a Media Library asset does not place it on the website; select it in a content field and publish the document. Existing section templates support content edits; new layouts require code changes.

## Enquiries and attachments

`/api/forms/quote` stores enquiries in Sanity before acknowledging success. Resend notifications run after storage, so notification failures do not discard saved enquiries. Studio groups submissions using the `Pacific/Auckland` timezone.

Quote forms support up to five JPG, PNG or WebP photos, up to 5 MiB each. Files upload in 512 KiB parts and are verified before completion. Upload capabilities expire after 30 minutes. Studio supports authenticated preview and download, and email notifications attach the original files.

Enquiries use restricted `formSubmissions.<UUID>` IDs; photo parts use `formSubmissionPhotos.<UUID>...` IDs. Preserve these protected namespaces. Customer photos must not be copied to the public editorial Media Library. Interrupted uploads remain incomplete. No automatic retention deletion is configured.

## Vercel deployment

The repository root contains the application. Use the Next.js framework preset, `npm ci` for installation and `npm run build` for the build. Leave the output directory at the framework default. Configure environment variables privately in the appropriate Vercel environments.

The Node engine in `package.json` selects Node 22.x even if the project setting selects another version. Match the project setting to Node 22.x to avoid the warning.

The 1 December 2026 install failure was caused by a missing nested `@sanity/client@7.28.0` lockfile entry. The lockfile has been regenerated without changing the declared dependency ranges. Commit `package.json` and `package-lock.json` together whenever dependencies change; use `npm install` to update the lockfile and `npm ci` to verify it.

Preview indexing protections are still configured in `vercel.json` and `public/robots.txt`. Enabling `SITE_INDEXING_ENABLED` alone does not remove the hosting `X-Robots-Tag: noindex, nofollow` header; review all indexing controls before launch.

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
