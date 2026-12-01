# Changes Log — Aditya — 01-12-26

Website: Tint A Window

Scope: the explicitly approved, backed-up conversion of 29 production pages and completion of the existing image import. The attached general audit template was not treated as approval for unrelated CTA, form, SEO or design changes.

## Points covered

| # | Point | Status | One line |
|---|---|---|---|
| 1 | Compact page content | Verified | 29 pages converted; original section identities preserved. |
| 2 | Current image storage and linking | Verified | 53 source images; all 416 placements linked. |
| 3 | Content preservation | Verified | Original values in 134 documents and 277 sections checked. |
| 4 | Private dataset rendering | Verified | Server-side token fallback restores website CMS reads. |

## User-visible changes

| Page/Component | What users see before | What users see now |
|---|---|---|
| Sanity page editor | Each section stored under its own object property | Same section content stored as keyed array entries. |
| Website images | Current images served from local fallbacks | Mapped images served from their matching Sanity assets. |
| Website text and SEO | Existing content | Same original values, checked against the backup. |
| Forms and CTAs | Existing labels, fields and behavior | Unchanged. No form fields removed. |

CTA label replacements: None. No visible text or layout changes were requested or made in this migration.

## Files changed for this approval

| File | What changed | Point # |
|---|---|---|
| .env.example | Explain server-only private-read token requirement | 4 |
| lib/sanity/client.ts | Use configured API token for private reads | 4 |
| lib/sanity/pages.ts | Read compact arrays and legacy objects | 1 |
| lib/sanity/types.ts | Type both supported content representations | 1 |
| sanity/contentMap.ts | Initialize compact keyed section arrays | 1 |
| sanity/schemas/pages.ts | Edit approved compact content format | 1 |
| scripts/import-sanity-media.mjs | Back up, journal, convert and link safely | 1–3 |
| scripts/lib/sanity-migration.mjs | Load local configuration; normalize section paths | 1–2 |
| scripts/migrate-sanity-content.mjs | Preserve compact format during future migrations | 1 |
| scripts/verify-sanity-media.mjs | Compare originals, checksums and dataset quota | 2–3 |
| README.md | Document approved migration and verification workflow | 1–4 |
| changes-log.md | Record this approved migration | 1–4 |

The checkout contains earlier user/session changes; they were not reset or included as new work in this approval. No new routes, pages, schema types or dependencies were added. The existing `pageSettings.content` field type changed as explicitly approved for this conversion.

## Backup and preservation evidence

- Full pre-conversion dataset snapshot: `.sanity/media-import-backups/full-production-1796105390127.ndjson`.
- Recovery journal: `.sanity/media-import-backups/normalization-journal.json` (restored).
- Verification report: `.sanity/media-import-backups/verification.json`.
- Backup directory is ignored by Git. Credentials are not included in these documents.
- Compared original values recursively, including text, arrays, ordering, SEO, links, image metadata and pre-existing asset references. New asset references are additive.
- All 416 references match the SHA-1 checksums of their 53 original local image files.
- Dataset attribute count reduced from 7,502 to 375, below its 2,000 limit.
- Read-only import preview reports zero remaining image updates.

## Verification

- TypeScript: passed, zero errors; no new errors relative to the zero-error baseline.
- Sanity schema extraction: passed.
- Production build: passed, including Studio and compact-content rendering.
- Lint: no lint script exists.
- Runtime HTML: About, Gallery and the residential privacy service page return 200 and render Sanity CDN images.
- Authenticated Studio UI interaction: not tested in this approval; migration and checks used the configured server API token.
- Responsive visual checks: About page hero/content inspected at 375, 768, 1024, 1280, 1440 and 1920 pixels; migrated image renders and layout remains readable. This was a focused migration check, not a complete site audit.
- Existing console issues observed: lowercase `fetchpriority` React warning and CTA `aria-haspopup` hydration mismatch from legacy scripts. Both were observed before this approval and were not changed in this migration. A browser-extension connection message also appeared.

## Manual steps and scope limits

- No manual image upload or linking remains for the 416 mapped placements.
- Future image replacements: select/upload the image in Studio, set alt text and publish.
- Retain the ignored backup directory outside Git with the project backup.
- Hosting: deploy the code changes through the normal workflow; the existing configured server token is needed for private dataset reads. No deployment was performed.
- OG tags and staging takedown: unchanged and outside this approval. Existing SEO values were preserved.

---

# Changes Log — Aditya — 01-12-26

Website: Tint A Window

## Approved Phase 2 audit fixes

This section records the audit implementation approved after Phase 1. The earlier migration record above remains unchanged. Stack: Next.js 15 App Router, React 19, Sanity and Resend. Detected lead CTA: **Get a Quote**. Live-domain setting: https://www.tintawindow.co.nz. No live CMS writes or hosting changes were performed in this phase.

## Points covered

| # | Point | Status | One line |
|---|---|---|---|
| 1 | CTA consistency | Code verified; CMS step pending | Keep Get a Quote fallback and CMS ownership. |
| 2 | Popup/form sameness | Verified implementation; CMS copy pending | Existing shared quoteFields generator retained for all three placements. |
| 3 | Submit button | Code verified; CMS step pending | Submit fallback and Submitting... loading; published contact copy still Continue. |
| 4 | Thank-you redirect | Verified with mocks | Await accepted response; close popup before redirect; failures retain details. |
| 5 | Thank-you indexing | Partly; launch step pending | Permanently noindex and excluded from sitemap; global staging robots block retained. |
| 6 | OG/Twitter tags | Verified locally | Shared blog helper now guarantees an absolute fallback image. |
| 7 | OG verification | Local verification; live pending | Initial-HTML checks; Ahrefs checks required after deployment. |
| 8 | Internal linking/Rich fields | Verified locally | Optional siblings and relatedLinks; original schema fields retained. |
| 9 | Static CTA | Verified locally | One desktop floating CTA; reuse existing mobile bar. |
| 10 | Staging | Manual hosting step pending | Existing preview protections retained; no deployment or takedown. |

## USER-VISIBLE CHANGES

CMS-managed values continue to win. Fallback changes below appear where an existing published field does not override them. No form fields removed. No form fields added, renamed or reordered. Fields remain name, email, phone, city, property, services, message, photos and measurements; no Subject field existed in the audited implementation.

| Page/Component | What users see before | What users see now |
|---|---|---|
| Shared form submit fallback | Continue | Submit; existing published contact/home copy can still override it. |
| Shared form while sending | No waiting state | Disabled button showing Submitting...; duplicate submissions prevented. |
| Shared form API failure | Immediate thank-you redirect | Details retained; retry allowed; error: We could not send your enquiry. Your details are still here. Please try again or call us. |
| Successful enquiry | Redirect before API acceptance | Redirect only after a successful accepted response; popup closes first. |
| Accepted confirmation fallback | Preview completion wording | Thank you for your enquiry. / Your enquiry has been sent to our team. |
| Direct thank-you visit | Existing page content | Same direct-visit behavior; no false accepted receipt. |
| Form photo help fallback | Up to 5 JPG, PNG or WebP photos, 5 MB each. | Appended: Files stay on your device; please email the photos to our team. Published help needs the same manual update. |
| Contact review-copy fallback | The form on this review website demonstrates the enquiry and thank-you journey only; completing it does not request a booking, callback or quote. | Submit the form to send your enquiry to our team. If it cannot be sent, your details stay in the form so you can try again or contact us directly. |
| Thank-you SEO fallback | Review enquiry-journey description | Confirmation for window film quote enquiries sent to the Tint A Window team. |
| Desktop website | No desktop floating lead CTA | Brand-colored Get a Quote button above 1100px; opens existing popup; hides when footer is visible or popup/menu opens. |
| Mobile website | Existing fixed enquiry/call bar and 82px spacing | Same bar; bottom spacing also includes the device safe area. |
| Related pages | No optional relatedLinks section | Related pages appears only when valid published references exist. |
| Existing text/images/blog | Plain content and existing Portable Text | Identical fallback when Rich is empty; optional Rich content supports emphasis and safe links. |
| Blog social preview | Could omit OG/Twitter image | Absolute CMS image or architecture.webp fallback. |
| Browser runtime | fetchpriority and aria-haspopup hydration warnings | Correct React image props and server-rendered popup attributes. |

## CTA label replacements

Lead CTA wording remains Get a Quote. Submit-label fallback replacements:

| File | Old label | New label |
|---|---|---|
| content/quote-form.ts | Continue | Submit |
| sanity/defaults.json | Continue in seeded submit-copy entries | Submit |
| public/site.js | No loading label | Submitting... |
| sanity/schemas/globalContent.ts | No optional submission labels | Submit / Submitting... defaults |

Published CMS text was not replaced. Existing CMS link labels, tel links and mailto links retain their behavior and precedence.

## New routes / pages / schema types / dependencies

None. New helper/component files reuse existing routes, forms, document types and installed packages. Both schema extractions contain the same 48 registered types. Existing schema validation and field types were preserved. No package or lockfile edits were made for this Phase 2.

## Sanity Rich fields and manual steps

Optional new siblings use Normal/H2/H3, bullet/numbered lists, Bold/Italic, external URL links and references to existing pageSettings/service/location/blogPost documents. Missing references render as text; no route is invented. Raw embedded Rich references are resolved server-side using published documents; existing body projections remain supported. Empty Rich values fall back to the original plain field. SEO/JSON-LD descriptions flatten Rich content to plain text.

| Existing schema area | Optional additions |
|---|---|
| contentCopy | textRich |
| accessibleImage, video | captionRich |
| seo | metaDescriptionRich, ogDescriptionRich |
| globalContent.confirmation | messageRich |
| globalContent.testimonials entries | excerptRich |
| globalContent.structuredData | descriptionRich |
| globalContent | hoursRich; submitLabel, submittingLabel, submitError |
| service, location | summaryRich |
| blogCategory, blogTag | descriptionRich |
| blogPost | excerptRich |
| blogPageSection and existing embedded blog sections | introRich where intro already exists |
| service, blogPost, About pageSettings | relatedLinks |

About is the existing page.about singleton, not a new document type. There are no standalone about, team or billing document types; none were added. Form-submission records and codeBlock.code are not editorial paragraph fields and were left unchanged. Required legacy plain fields remain required.

Manual CMS updates, then publish:

1. In global.enquiryUi, set optional submitLabel to Submit and submittingLabel to Submitting...; optionally set submitError to the error wording above. This provides the shared CMS owner for the existing homepage/contact/popup submit buttons. Local production browser verification currently shows contact **Continue** and popup **Submit**, so this published label update is still required.
2. Review the existing submit-copy entries in global.enquiryUi regions, page.home sections and page.contact-for-window-tinting content. Keep them consistent with Submit. The new explicit submitLabel wins when populated.
3. Update published contact WHAT HAPPENS NEXT review-only sentence to the approved replacement above. The existing published copy currently overrides the code fallback.
4. Update published photo-help copy in the shared enquiry region and homepage/contact content with the exact appended wording above. Photo bytes are still not uploaded or emailed: the preserved endpoint receives filename/type/size metadata only. Actual transport was not added.
5. Review global.enquiryUi.confirmation heading/message and page.thank-you SEO metaDescription/ogDescription. Replace any old preview-only wording with the accepted-enquiry wording above, then publish. Do not change direct-visit content unless separately desired.
6. Populate optional Rich fields and relatedLinks as needed, retaining required plain values. Leave Rich fields empty to preserve existing output. Publish content changes normally; the existing no-store server reads require no webhook.
7. Authenticated Studio editing/publishing and actual email delivery remain user checks. No live CMS content was edited here, and no CORS/webhook configuration changed.

## Hosting and indexing manual steps

Deploy through the normal hosting workflow. Check NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, NEXT_PUBLIC_SITE_URL, SANITY_API_TOKEN (or SANITY_READ_TOKEN), RESEND_API_KEY, RESEND_FROM_EMAIL, RESEND_TO_EMAIL and SITE_INDEXING_ENABLED by name; no values are recorded here. One production content dataset remains in use.

Keep staging protected until the live domain is verified. Existing public/robots.txt Disallow: / and Vercel noindex policy remain; releasing them needs the separate launch decision identified in Phase 1. At launch, robots must allow crawlers to fetch /thank-you so they can see its permanent noindex; do not add a thank-you-specific disallow. Remove staging through the hosting dashboard only after checking live behavior. No hosting dashboard, environment, domain, staging or deployment changes were made.

## Verification results

- Dependencies were already installed. No dependency change required reinstalling or changing the lockfile.
- TypeScript: retained Node v22.23.4; zero errors. Phase 1 baseline: zero. New errors: zero; pre-existing errors: zero.
- Sanity schema extraction: passed into the system temp directory. Compared 48 registered types and 16,897 existing extracted schema properties after resolving compiler inline aliases; existing properties preserved.
- GROQ: pageQuery, globalsQuery and relatedLinks projection validated against the configured production dataset with read-only requests.
- Mocked shared-form tests: accepted response, no premature redirect, duplicate-click lock, HTTP failure, network failure, rejected response, invalid JSON, details retention, CMS label restoration, popup close-before-complete and payload keys passed. No real enquiry sent.
- Shared-form comparison: all three placements have identical controls, constraints and options after normalizing unique accessibility IDs.
- Confirmation tests: direct/invalid/accepted receipts and receipt consumption passed.
- Rich SSR tests: empty fallback, internal link, unresolved reference and nested-link prevention passed.
- Production build: passed using Node 22 and the retained WASM compiler. Rebuilds after the active-stylesheet wiring fix and future-article reference guard also passed; the final source passed the full build. The existing ignored experimental.useWasmBinary warning remains.
- Lint: no lint script exists. Next build type validation passed; no standalone lint result is claimed.
- Focused visual checks: contact hero/layout at 375, 768, 1024, 1280, 1440 and 1920px; no horizontal overflow in checked layouts. Mobile bar remains the sole bottom bar. Desktop CTA fixed positioning, popup opening/hiding and footer hiding verified. Mobile popup fits the viewport and hides the mobile bar. Blog listing and popup inspected. Full all-page/all-device visual acceptance remains a user check.
- Browser console: no warnings/errors recorded on checked contact/blog loads and popup interactions.
- Git diff --stat executed: 33 tracked files, 16,285 insertions, 1,769 deletions at the final check. This includes substantial pre-existing migration work and excludes untracked files; it is not a Phase 2-only diff. Phase 2 source edits are enumerated below. No commit, rollback or removal of prior work was performed.

## Not done / issues

Published CMS label/help/review copy updates, live Ahrefs verification, authenticated Studio acceptance, actual Resend delivery and deployment/indexing release remain pending. Global robots protection means point 5 is not fully launch-complete. No real form was submitted. Existing legacy enquiry_preview_complete analytics naming was retained; conversion tracking was outside approval. Photo transport remains metadata-only. No claim is made that these manual steps are complete.

## Files changed in Phase 2

| File | What changed | Point # |
|---|---|---|
| app/legacy.css | Apply active CTA, form and safe-area styles | 3,9 |
| public/client-polish.css | Keep source styles aligned with active bundle | 3,9 |
| public/site.js | Await acceptance; preserve failures; prevent duplicate submissions | 2,3,4 |
| public/enquiry-flow.js | Require accepted receipt; support Rich confirmation | 4,8 |
| content/quote-form.ts | Submit fallback, error status and photo guidance | 2,3 |
| content/customer-polish.ts | Correct local preview-only enquiry wording | 2 |
| content/routes.ts | Correct thank-you SEO fallback | 4,6 |
| sanity/defaults.json | Update local submit, confirmation and SEO defaults | 3,4,6 |
| sanity/schemas/richFields.ts | Define optional Rich sibling and reference helpers | 8 |
| sanity/schemas/objects.ts | Add optional copy, caption and SEO siblings | 8 |
| sanity/schemas/globalContent.ts | Add optional labels and Rich global siblings | 3,8 |
| sanity/schemas/collections.ts | Add summaryRich and service relatedLinks | 8 |
| sanity/schemas/blog.ts | Add optional Rich siblings and article relatedLinks | 8 |
| sanity/schemas/embeddedContent.ts | Add Rich introductions to existing embedded sections | 8 |
| sanity/schemas/pages.ts | Add optional relatedLinks for existing About singleton | 8 |
| sanity/inputs/ContextImageInput.tsx | Match new Rich caption visibility to plain captions | 8 |
| lib/sanity/types.ts | Type optional Rich fields and published references | 8 |
| lib/sanity/richContent.ts | Detect populated Rich content; flatten SEO text | 6,8 |
| lib/sanity/richText.ts | Project reference dates and optional relatedLinks | 8 |
| lib/sanity/references.ts | Resolve embedded Rich references to published documents | 8 |
| lib/sanity/routes.ts | Guard missing routes and future article references | 8 |
| lib/sanity/queries.ts | Fetch optional Rich fields, labels and relatedLinks | 3,8 |
| lib/sanity/fetch.ts | Hydrate nested Rich references in website documents | 8 |
| lib/sanity/template.ts | Render Rich markers; preserve labels and popup attributes | 1,2,3,8 |
| lib/sanity/pages.ts | Render optional Rich collection card summaries | 8 |
| lib/sanity/collections.ts | Read summaryRich and service relatedLinks | 8 |
| lib/sanity/blog.ts | Read Rich blog fields and article relatedLinks | 8 |
| lib/sanity/metadata.ts | Force thank-you noindex; flatten Rich SEO descriptions | 5,6,8 |
| lib/sanity/metadataFields.ts | Guarantee absolute social image; support Rich descriptions | 6,8 |
| components/cms/RichText.tsx | Render Rich when populated, preserving plain fallback | 8 |
| components/cms/PortableText.tsx | Support inline Rich, captions and safe link context | 8 |
| components/cms/CmsMarkup.tsx | Render Rich slots; correct React fetchPriority handling | 8 |
| components/cms/SanityImage.tsx | Render optional Rich image captions | 8 |
| components/cms/RelatedPages.tsx | Render optional valid related-page references | 8 |
| components/cms/FloatingQuoteCta.tsx | Hide existing-popup CTA when footer becomes visible | 9 |
| components/cms/CmsShell.tsx | Wire shared submission messages and desktop CTA | 3,4,8,9 |
| components/layout/PageMain.tsx | Render relatedLinks and Rich JSON-LD descriptions | 6,8 |
| components/blog/BlogParts.tsx | Render Rich summaries and preserve popup CTA behavior | 2,8 |
| components/blog/BlogListing.tsx | Render Rich banner and taxonomy descriptions | 8 |
| app/(website)/blog/[slug]/page.tsx | Render Rich excerpt, metadata and relatedLinks | 6,8 |
| app/(website)/blog/category/[slug]/page.tsx | Use optional Rich taxonomy description for metadata | 6,8 |
| app/(website)/blog/tag/[slug]/page.tsx | Use optional Rich taxonomy description for metadata | 6,8 |
| changes-log.md | Preserve migration history and record approved audit fixes | 1–10 |

Source edits in this phase were limited to the approved files listed above. Prior route restructuring, package changes, migration scripts, backups and other existing working-tree changes were retained. Temporary verification scripts/results were written outside the project; build cache is generated locally.

## OG tags and pages to check in Ahrefs

Missing before: blog OG/Twitter image when neither page nor global CMS image was set. Added: one absolute image fallback through the existing shared metadata helper, also covering existing article/category/tag routes. Existing title, description, canonical, URL, site name, locale, type and Twitter-card behavior remain CMS-first. An invalid CMS image safely falls back.

Local HTTP verification passed for **34 routes**, each with initial-response HTML OG/Twitter tags and canonical URLs. /studio returned 200 on the same server; an unknown path returned 404; /thank-you had noindex and was absent from sitemap. No client-side-only metadata claim is used. Future-dated article reference suppression was also tested.

Use Ahrefs SEO Toolbar on the deployed site for every route below. Dynamic article/category/tag pages already have route adapters; check each published CMS slug after publishing/deployment. No synthetic posts or new routes were created.

| Route | Expected OG title | Expected description | Expected image | Expected OG URL |
|---|---|---|---|---|
| / | Window Tinting Christchurch \| Tint A Window | Window tinting for Christchurch homes and businesses, with selected South Island service. Explore heat, glare, privacy and glass protection. Get a Quote. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz |
| /about | About Tint A Window \| Our Family Story | Meet the family behind Tint A Window. Bill’s practical window-film knowledge and Roxana’s personal approach shape the way we look after your project. | https://www.tintawindow.co.nz/assets/shoot-team-conversation-balanced-720.webp | https://www.tintawindow.co.nz/about |
| /blog | Window Film Advice \| Tint A Window | Window film advice, practical guidance and updates from Tint A Window. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz/blog |
| /commercial-window-tinting-services | Commercial Window Tinting Christchurch \| Tint A Window | Window film for Christchurch workplaces, retail and hospitality. Plan heat control, glare, privacy and glass protection around the people using your building. | https://www.tintawindow.co.nz/assets/client-054-1200.webp | https://www.tintawindow.co.nz/commercial-window-tinting-services |
| /commercial-window-tinting/anti-glare-window-films | Commercial Glare Control Christchurch \| Tint A Window | Commercial anti-glare window film for Christchurch workspaces. Balance screen comfort, daylight and appearance with advice for your existing glazing. | https://www.tintawindow.co.nz/assets/client-045-1600.webp | https://www.tintawindow.co.nz/commercial-window-tinting/anti-glare-window-films |
| /commercial-window-tinting/anti-graffiti-window-films | Anti Graffiti Window Films Christchurch \| Tint A Window | Anti-graffiti film for suitable Christchurch commercial glass. Discuss a replaceable protective surface for shopfronts, entrances and exposed glazing. | https://www.tintawindow.co.nz/assets/client-065-1600.webp | https://www.tintawindow.co.nz/commercial-window-tinting/anti-graffiti-window-films |
| /commercial-window-tinting/frosted-opaque-decorative-window-films | Commercial Frosted Film Christchurch \| Tint A Window | Frosted, opaque and decorative film for Christchurch commercial glass. Plan privacy, patterns and coverage for partitions, meeting rooms and shared spaces. | https://www.tintawindow.co.nz/assets/client-056-1200.webp | https://www.tintawindow.co.nz/commercial-window-tinting/frosted-opaque-decorative-window-films |
| /commercial-window-tinting/heat-rejection-solar-protection-window-films | Commercial Heat Control Christchurch \| Tint A Window | Commercial solar control and heat-rejection window film in Christchurch. Discuss glazing suitability, samples and installation around your building’s use. | https://www.tintawindow.co.nz/assets/client-051-1200.webp | https://www.tintawindow.co.nz/commercial-window-tinting/heat-rejection-solar-protection-window-films |
| /commercial-window-tinting/safety-security-window-films | Commercial Safety Film Christchurch \| Tint A Window | Safety and security film for Christchurch businesses. Discuss help holding broken glass together, suitable products and the installation your building needs. | https://www.tintawindow.co.nz/assets/work-4-large.webp | https://www.tintawindow.co.nz/commercial-window-tinting/safety-security-window-films |
| /contact-for-window-tinting | Contact Tint A Window \| Request a Window Film Quote | Talk to Tint A Window about your Christchurch or South Island project. Call 0800 368 468 or prepare an enquiry with your priorities, photos and measurements. | https://www.tintawindow.co.nz/assets/client-van-polished.webp | https://www.tintawindow.co.nz/contact-for-window-tinting |
| /design-review | Tint A Window \| Design Review & Brand Guidelines | Version 7 design review: completed audit changes, page and keyword ownership, project-story layout and remaining client evidence for Tint A Window. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz/design-review |
| /design-review/project-story | Project Story Layout \| Tint A Window Design Review | Internal project-story template for approved project facts and imagery. This layout is not a published Tint A Window case study. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz/design-review/project-story |
| /locations | South Island Window Tinting Locations \| Tint A Window | Find your local window tinting service for homes and businesses across these South Island locations. Explore solutions for heat, glare, fading and privacy. | https://www.tintawindow.co.nz/assets/lake-large.webp | https://www.tintawindow.co.nz/locations |
| /locations/arrowtown | Window Tinting Arrowtown \| Service Area \| Tint A Window | Local window tinting in Arrowtown for less heat and glare, improved privacy and help reducing fading on home interiors. | https://www.tintawindow.co.nz/assets/glazing-large.webp | https://www.tintawindow.co.nz/locations/arrowtown |
| /locations/ashburton | Window Tinting Ashburton \| Service Area \| Tint A Window | Your local window tinting service in Ashburton, helping homes and businesses manage heat, glare, fading and privacy. | https://www.tintawindow.co.nz/assets/view.webp | https://www.tintawindow.co.nz/locations/ashburton |
| /locations/christchurch | Christchurch Window Film Assessments \| Tint A Window | Local window tinting in Christchurch for cooler living spaces, less glare, improved privacy and help reducing fading in your home or business. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz/locations/christchurch |
| /locations/cromwell | Window Tinting Cromwell \| Service Area \| Tint A Window | Local window tinting in Cromwell to help keep sunny rooms more comfortable, reduce fading and improve privacy. | https://www.tintawindow.co.nz/assets/view.webp | https://www.tintawindow.co.nz/locations/cromwell |
| /locations/geraldine | Window Tinting Geraldine \| Service Area \| Tint A Window | Local window tinting in Geraldine for homes and businesses, helping reduce heat, glare and fading while improving privacy. | https://www.tintawindow.co.nz/assets/residential.webp | https://www.tintawindow.co.nz/locations/geraldine |
| /locations/oamaru | Window Tinting Oamaru \| Service Area \| Tint A Window | Your local window tinting service in Oamaru for more comfortable rooms, less glare, improved privacy and reduced fading. | https://www.tintawindow.co.nz/assets/residential.webp | https://www.tintawindow.co.nz/locations/oamaru |
| /locations/queenstown | Window Tinting Queenstown \| Service Area \| Tint A Window | Local window tinting in Queenstown to help reduce heat, glare and fading while improving privacy in homes and businesses. | https://www.tintawindow.co.nz/assets/glazing-large.webp | https://www.tintawindow.co.nz/locations/queenstown |
| /locations/temuka | Window Tinting Temuka \| Service Area \| Tint A Window | Your local window tinting service in Temuka for privacy, heat control, glare reduction and help protecting interiors from fading. | https://www.tintawindow.co.nz/assets/interior.webp | https://www.tintawindow.co.nz/locations/temuka |
| /locations/timaru | Window Tinting Timaru \| Service Area \| Tint A Window | Local window tinting in Timaru for homes and businesses. Reduce heat and glare, improve privacy and help protect interiors from fading. | https://www.tintawindow.co.nz/assets/interior.webp | https://www.tintawindow.co.nz/locations/timaru |
| /locations/waimate | Window Tinting Waimate \| Service Area \| Tint A Window | Local window tinting in Waimate for homes and businesses. Help reduce heat, glare and fading while adding privacy where you need it. | https://www.tintawindow.co.nz/assets/lake-large.webp | https://www.tintawindow.co.nz/locations/waimate |
| /locations/wanaka | Window Tinting Wānaka \| Service Area \| Tint A Window | Your local window tinting service in Wānaka for heat control, glare reduction, privacy and help protecting interiors from fading. | https://www.tintawindow.co.nz/assets/lake-large.webp | https://www.tintawindow.co.nz/locations/wanaka |
| /residential-window-tinting-services | Residential Window Tinting Christchurch \| Tint A Window | Residential and house window tinting in Christchurch. Compare films for heat, glare, privacy, fading and glass protection, chosen around your home. | https://www.tintawindow.co.nz/assets/client-019-1600.webp | https://www.tintawindow.co.nz/residential-window-tinting-services |
| /residential-window-tinting/anti-glare-window-films | Anti Glare Window Film Christchurch \| Tint A Window | Soften harsh light in your Christchurch home. Compare anti-glare film around screens, seating, daylight and the view you want to keep. | https://www.tintawindow.co.nz/assets/client-026-1600.webp | https://www.tintawindow.co.nz/residential-window-tinting/anti-glare-window-films |
| /residential-window-tinting/fade-reduction-window-films | Fade Reducing & UV Window Film Christchurch \| Tint A Window | Help protect Christchurch home interiors from sunlight-related fading. Compare UV, light and heat performance around your furnishings and existing glass. | https://www.tintawindow.co.nz/assets/client-062-1600.webp | https://www.tintawindow.co.nz/residential-window-tinting/fade-reduction-window-films |
| /residential-window-tinting/frosted-opaque-window-films | Frosted and Opaque Window Film Christchurch \| Tint A Window | Frosted and opaque film for Christchurch homes. Plan coverage for bathrooms, sidelights and entry glass, with privacy and light considered together. | https://www.tintawindow.co.nz/assets/client-040-1200.webp | https://www.tintawindow.co.nz/residential-window-tinting/frosted-opaque-window-films |
| /residential-window-tinting/heat-control-window-films | Heat Control Window Film Christchurch \| Tint A Window | Heat control film for sunny Christchurch homes. Reduce solar heat while considering daylight and the view, with a film selected for your existing glass. | https://www.tintawindow.co.nz/assets/client-020-1600.webp | https://www.tintawindow.co.nz/residential-window-tinting/heat-control-window-films |
| /residential-window-tinting/privacy-window-films | Privacy Window Film Christchurch \| Tint A Window | Privacy film for Christchurch homes, chosen around overlooking, daylight and the view. Compare reflective, frosted and opaque options for each room. | https://www.tintawindow.co.nz/assets/client-064-1600.webp | https://www.tintawindow.co.nz/residential-window-tinting/privacy-window-films |
| /residential-window-tinting/safety-security-window-films | Safety & Security Window Film Christchurch \| Tint A Window | Safety and security film for Christchurch homes. Explore help holding broken glass together, with the glass, film and installation assessed for your needs. | https://www.tintawindow.co.nz/assets/glazing-large.webp | https://www.tintawindow.co.nz/residential-window-tinting/safety-security-window-films |
| /thank-you | Thank You \| Tint A Window | Confirmation for window film quote enquiries sent to the Tint A Window team. | https://www.tintawindow.co.nz/assets/architecture.webp | https://www.tintawindow.co.nz/thank-you |
| /window-tinting-faq | Window Film FAQs \| Tint A Window | Questions about window film, privacy, double glazing, installation and aftercare. Read practical guidance and explore the service suited to your property. | https://www.tintawindow.co.nz/assets/glazing-large.webp | https://www.tintawindow.co.nz/window-tinting-faq |
| /window-tinting-gallery | Window Tinting Projects & Gallery \| Tint A Window | Explore Tint A Window projects for homes and businesses, alongside photographs of our installation work. Discuss film options for your own glass. | https://www.tintawindow.co.nz/assets/view.webp | https://www.tintawindow.co.nz/window-tinting-gallery |

---

## Requested live CMS updates and delivery check — 01-12-26

Aditya explicitly authorized live Sanity copy updates and a Resend test email in the follow-up request, superseding the earlier read-only CMS restriction for this work.

### Sanity copy

- Saved all 198 existing raw dataset documents before writes in the ignored .sanity/cms-update-backups directory. No drafts existed at the time of backup.
- Patched page.contact-for-window-tinting, section.contact-for-window-tinting.03 and section.home.12 with revision guards. Exact submit text/display descriptors changed Continue → Submit; photo help explains files remain on the device; the contact review-only sentence was replaced with the approved submission wording.
- Created the missing global.enquiryUi singleton using the existing globalContent schema and local default structure, with Submit, Submitting..., the approved error message, and accepted-enquiry confirmation heading/message. No new schema/document type was added.
- Compared every original document with the backup after mutation, excluding system revision timestamps; only the planned copy changes differed. Image links and unrelated content were preserved.
- Fresh homepage/contact responses show Submit on both inline and popup forms, include updated photo guidance and omit the old review-only sentence. Published thank-you SEO had no old document to replace; its corrected code fallback remains in use.

### Resend delivery

- Attempted the explicitly requested test using the configured sender/recipients. Resend rejected the request with validation_error because the sender domain was not verified. No test email was accepted or delivered; no successful delivery is claimed.
- The configured domain exists in Resend with pending status. Requested a verification recheck.
- Public DNS checks found the required DKIM TXT and both SPF CNAME records absent (NXDOMAIN). These records must be added at the existing DNS provider before sending can work. No sender substitution or DNS change was made.
- Exact public DNS record instructions: Changes/Resend-DNS-01-12-26.md. No API keys, tokens or environment values are included.

### Studio images

- Confirmed 53 image assets and all 416 existing mapped image links. No missing reference was found. The exact Media Library GROQ query returns 53 assets; all 53 CDN thumbnails returned successful image responses.
- Studio opens on localhost:3000/studio but the available browser is signed out. Authenticated reproduction of the reported missing images in both Media Library and page image fields is pending sign-in. No image re-upload or speculative schema change was made.
- Source code and dependencies were unchanged in this follow-up. Build/type results above remain the last code verification; this follow-up changed CMS content and documentation only.

### Signed-in Studio image verification — 01-12-26

After Aditya confirmed sign-in, checked the authenticated Studio in the browser profile containing the existing signed-in localhost Studio tab.

- Media Library: rendered 53 image cards. Visible thumbnails loaded; no broken loaded thumbnails observed. The previous server-side check confirmed all 53 image CDN responses. Library search/upload controls remain available.
- About page: opened the hero section's existing image field; both the thumbnail and full 1536 × 1024 preview rendered.
- Image Select picker: opened from the existing image options menu; all 53 assets appeared with image thumbnails. Closed without selecting, replacing or publishing anything.
- Homepage hero: existing image preview loaded at 1920 × 1440.
- Gallery: section-level Images is intentionally empty; photographs are stored inside Cards, questions and repeating items. Opened the first card → Images → image field; thumbnail and full 1920 × 1440 preview rendered.
- No image-related browser console errors observed. Existing unrelated structure-list apiVersion warnings remain.
- The reported blank-image failure did not reproduce in the signed-in session. No additional code, schema, upload, content or dependency change was justified or made. No claim of a new code fix is made.
- Left the existing signed-in Studio tab displaying the working Gallery image preview. No CMS edits or publishes were performed during these checks.

---

## Form submission records — Aditya — 01-12-26

Website: Tint A Window. Follow-up scope: save lead enquiries in Sanity and verify the screenshot-style form/year/month dashboard. User explicitly authorized synthetic form testing and the resulting CMS records.

### Changes

| Area | Before | Now |
|---|---|---|
| Submission storage | Skipped without a separate submissions dataset | Uses the existing production dataset by default. |
| Record access | No records stored | Random formSubmissions.<UUID> document IDs require authentication. |
| Form acceptance | Depended on Resend acceptance | Requires successful Sanity save; email notification runs afterwards. |
| Failed Sanity write | Could be silently skipped after response | Returns 503, retaining the visitor's form details. |
| Studio | Form Submissions omitted in the single workspace | Form → year → month → newest-first records, with counts. |
| Accepted thank-you next-step note | Incorrectly said online sending was unavailable | Confirms the enquiry was recorded and explains separate photo email. |
| Direct thank-you visit / CMS custom next-step text | Existing wording | Preserved. |

No form fields removed, renamed, added or reordered. No new routes, schema types, dependencies, dataset, paid plan or visibility change. Enabled the existing formSubmission schema in the existing Studio workspace. Existing separate submissions workspace remains supported for compatibility.

### Privacy and configuration

The actual production dataset is public; earlier references to a private dataset described the protected editorial-read behavior, not the dataset ACL. Sanity restricts dotted document IDs to authenticated access. The writer now always supplies a random protected ID, never an auto-generated root ID or personal information in the ID. Confirmed both API and API CDN anonymous reads cannot retrieve either synthetic test record; the direct-document endpoint was also checked for the first record. Existing website queries remain limited to editorial types and do not fetch enquiries. No server token is exposed to the browser.

Official ID/path access documentation: https://www.sanity.io/docs/content-lake/ids

The existing server-only SANITY_API_TOKEN supports saving; optional SANITY_WRITE_TOKEN retains precedence. No real environment file changed. One production dataset is retained. The record stores name, email, phone, message, source page, form placement, city, property, services, measurements, selected photo filenames, New/Contacted/Closed status and timestamps. Photo bytes are not uploaded by the enquiry form.

### Files changed

| File | Change |
|---|---|
| sanity/lib/writeClient.ts | Fall back to the configured production dataset. |
| lib/forms/saveSubmission.ts | Protected random IDs, placement and explicit save result. |
| app/api/forms/quote/route.ts | Await durable save; notify independently after acceptance. |
| sanity.config.ts | Register existing submissions schema and navigation. |
| sanity/structure/formSubmissionsStructure.ts | Keep form entry visible; version monthly list queries. |
| public/enquiry-flow.js | Correct accepted next-step note; preserve CMS custom copy. |
| .env.example | Clarify existing token supports protected record writes. |
| README.md | Document single-dataset storage and acceptance behavior. |
| changes-log.md | Record implementation and observed verification. |

### Verification

- TypeScript baseline: zero errors. Updated TypeScript: zero errors.
- Production build passed with retained Node 22; Studio and all existing routes compiled. The existing WASM-option warning remains. The later public JavaScript note adjustment is served directly and was checked with unit and browser tests.
- Mocked tests passed: protected ID format, field preservation, honeypot exclusion, non-mutating normalization, save failure response, validation, storage-before-acceptance, email failure independence and Auckland year rollover.
- Browser contact form: submitted TEST DELETE ME - Sanity storage check with synthetic contact data, Privacy service and measurements. Record saved, exact fields verified, then redirected to thank-you.
- Browser popup: submitted TEST DELETE ME - Popup storage check with synthetic data. Record saved, dialog closed and thank-you redirected; corrected accepted next-step note appeared.
- Studio: Form Submissions → Window film quote enquiry → 2026 → December (2). Both records are visible; first record opened and verified. The clearly marked test records were retained for Aditya's review.
- Anonymous access: neither test record returned through unauthenticated API/CDN queries. No customer data was used in tests.
- Resend notification attempted after saving; server logged email failure because sender DNS verification remains pending. No email delivery is claimed. Sanity records are saved despite this notification failure.
- Lint: no standalone lint script exists.
- No deployment performed. The new storage behavior is running locally and must be deployed through the normal workflow for the hosted site.

---

## Original form photo storage and email attachments — Aditya — 01-12-26

Website: Tint A Window. Authorized scope: store actual attached photos in Sanity, include originals as Resend attachments, and preserve all files/enquiry data when notification sending fails.

### User-visible changes

| Page/Component | Before | Now |
|---|---|---|
| Shared home/contact/popup form | Sent photo filenames and metadata only | Uploads original photo bytes before success. |
| Photo help | Files stay on the device; email separately | Photos are uploaded when you submit. |
| Accepted thank-you next-step note | Asked visitors to email selected files separately | Confirms enquiry and attached photos were recorded. |
| Studio enquiry | Filename information only | Attached photos supports authenticated preview and original download. |
| Email notification | No attachments | Includes original files as binary Resend attachments. |
| Failed Resend notification | Enquiry retained, no actual photos | Completed enquiry and all original photos remain stored. |
| Interrupted/invalid photo upload | Not applicable | No success acknowledgment; Studio shows incomplete upload. |

No form fields removed, hidden, renamed, reordered or added. Existing upload limit remains five JPG/PNG/WebP photos up to 5 MiB per file. Existing CMS copy retains precedence; four published editorial documents' photo-help copy was backed up and updated to describe actual upload. Compared all other editorial document values against the original backup and found no unrelated changes.

### Storage and request behavior

The browser uses the existing /api/forms/quote route to start a protected enquiry, upload 512 KiB file parts, and complete only after all files pass size, format-signature and SHA-256 integrity checks. Request bodies are bounded while streaming. The upload capability is random, scoped to the enquiry, stored as a hash and expires after 30 minutes. Repeated identical part uploads are safe; changed retry data is rejected. Completed requests do not schedule duplicate notification emails.

Original bytes are stored in the existing production dataset using restricted dotted IDs. The parent remains the existing formSubmission type. Internal photo-part documents use the new storage-only type formSubmissionPhotoChunk and are not registered as an editorial Studio type. These are protected Content Lake documents, not publicly accessible image/file CDN assets. Existing website content queries exclude both submissions and photo-part documents. No new dataset, route, dependency, paid plan or environment variable was added.

The optional read-only photos array and hidden upload-state/capability fields were added to the existing submission schema without altering existing fields. The Studio component fetches original parts through the signed-in editor client, verifies checksums and creates a local blob preview/download. It does not expose API keys or public photo URLs.

Resend receives original binary attachment content plus filename/MIME type after storage completion. The configured domain remains pending; real delivery is not claimed. Email success is independent of storage acceptance. No customer files were copied to the website Media Library.

### Files changed

| File | Change |
|---|---|
| app/api/forms/quote/route.ts | Bounded upload phases and post-save attachment notification. |
| lib/forms/photoStorage.ts | Shared protected-part addressing and metadata format. |
| lib/forms/photoUploads.ts | Scoped uploads, original reconstruction and integrity verification. |
| lib/forms/saveSubmission.ts | Save optional protected upload state alongside enquiry. |
| lib/forms/validation.ts | Validate nonempty files, sizes, MIME and safe filenames. |
| lib/forms/email.ts | Pass binary original attachments to Resend. |
| lib/forms/templates/quote.ts | Describe attached files instead of filename-only selection. |
| sanity/lib/writeClient.ts | Allow longer server reads for original photo data. |
| sanity/schemas/formSubmission.ts | Add optional read-only photo fields and upload metadata. |
| sanity/inputs/SubmissionPhotosInput.tsx | Authenticated preview, integrity check and original download. |
| public/site.js | Upload actual file parts before accepted redirect. |
| public/enquiry-flow.js | Confirm recorded photos after successful upload. |
| content/quote-form.ts | Correct shared photo-upload guidance. |
| sanity/defaults.json | Align local CMS photo-help defaults. |
| README.md | Document photo protocol, privacy and storage format. |
| changes-log.md | Record changes, actual checks and remaining delivery limit. |

### Verification results

- TypeScript passed with zero errors; baseline zero. Production build passed with retained Node 22 and the cached WASM compiler. Existing useWasmBinary warning remains. No standalone lint script exists.
- Local Sanity schema extraction passed. No original fields were removed or retyped.
- Mocked full-handler/storage/email tests passed at the maximum 5 × 5 MiB selection: all 25 MiB retained byte-for-byte; all five original Buffers, filenames and MIME types reached the Resend send payload. Simulated Resend rejection left saved photos/enquiry intact.
- Additional mocked checks passed: wrong capability, expired capability, missing parts, changed part retry, safe identical retry, request body limit, invalid MIME, metadata-only photo rejection, storage failure, no-photo compatibility and duplicate completion notification prevention.
- Real browser form: a JPEG of 84,934 bytes was received under the clearly marked Photos retained without Resend test enquiry; Sanity record reached complete state with the saved original photo metadata and checksum.
- Real HTTP upload: two synthetic PNGs, 655,843 and 125 bytes, uploaded in three parts. Reconstructed original bytes and SHA-256 hashes matched both source fixtures exactly. Record reached complete state and returned accepted success.
- Authenticated Studio: opened the synthetic photo enquiry under Form Submissions → Window film quote enquiry → 2026 → December. Attached photos rendered with preview/download controls. The large 512 × 320 preview loaded as a protected local blob with no browser console errors.
- Download: clicked Download original photo; the browser download-event helper timed out, but the actual file existed in Downloads and its SHA-256 matched the original. Thus the original download was verified from the resulting artifact.
- Privacy: anonymous API and API CDN queries returned no parent enquiry or photo-part documents for the synthetic upload.
- Actual notification attempt: server logged Resend failure after storage. A current domain-status recheck still returned pending. Real attachment inbox delivery remains unverified until sender DNS is configured; the successful storage tests were performed with that failure present.
- Temporary test scripts and synthetic source images were placed outside the repository. Ignored verification reports are in .sanity/photo-upload-verification; editorial copy backups are in .sanity/photo-upload-backups. Clearly marked test enquiries/files are retained for review. No unrelated user enquiry was modified or deleted.
- No deployment performed. Hosted use requires deployment of this code. Existing schema/content/image links and unrelated local servers were preserved.

### Operational limits

A maximum-size upload uses one enquiry document and up to 50 restricted photo-part documents; these count toward the Sanity document/storage quotas. Interrupted upload records remain incomplete and protected. No automatic retention deletion was introduced. Original photo bytes cannot be recovered for historical filename-only enquiries submitted before this implementation.
