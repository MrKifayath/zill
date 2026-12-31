# Zill Studios

Independent design and development studio. This Next.js app contains the homepage, eight project pages, a services directory with nine detail pages and a reviewable enquiry form. See [the launch checklist](ROADMAP.md) for remaining work and performance measurements.

## Local preview

Use Node 22.13 or newer and pnpm 10.27.0. From the repository root run the following commands in PowerShell. Keep an existing local environment file if you already have one.

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
pnpm dev --hostname 127.0.0.1 --port 3138
```

Open [the homepage](http://127.0.0.1:3138/). The dock links to individual projects and opens [Services](http://127.0.0.1:3138/#services) within the homepage. [Service links](http://127.0.0.1:3138/#services/websites) expand the matching tile. The Services heading opens [the directory](http://127.0.0.1:3138/services), and each expanded tile links to a dedicated service page. The form supports local drafts and optional Resend delivery.

## Environment

### Launch settings

Set `ZILL_PREVIEW_KEY` from the original ignored local environment in the hosting project's server environment. Keep it out of Git, client variables and untrusted fork builds. The eight encrypted files in private/previews require this key. If it is missing or invalid, the preview route returns 503. Rotating this key requires regenerating the preview files. Keep a backup in the studio’s password manager.

Use trusted preview environments for QA. Vercel production builds and builds with ZILL_INDEXING=true redirect the alternate viewer studies to their canonical case pages. Fresh visits start with full motion. Visitors can select Reduce motion during their visit.

Use https://zill.website as the primary domain and redirect www to it. Verify zill.website for sending in Resend. Set RESEND_API_KEY to a domain-restricted sending key and CONTACT_TO to a monitored inbox in the production environment at build and runtime. Rebuild after configuring them. The contact form sends from contact@zill.website with the visitor as Reply-To. Without both settings the form stays in draft mode. The rate limit is per server instance. Configure a shared rate limit at the host before public launch.

Set ZILL_INDEXING=true only for the public production build after approval. Check /robots.txt and /sitemap.xml. Leave it unset in previews.

### Project destinations

Zill keeps the Sunlight case-study URL variables. Copy [.env.example](.env.example) for local development. Configure public demo URLs in the hosting project's build environment and rebuild after changing them. These URLs appear in the rendered links. Never put credentials in them. Local environment files are ignored.

| Build variable | When unset |
| --- | --- |
| `FORMA_URL` | [Forma 75](https://formakeys.vercel.app/) |
| `CASA_SOLE_URL` | [Casa Sole](https://casa-sole.vercel.app/) |
| `CRUMB_AND_CO_URL` | Existing Crumb & Co. website at https://crumbandco.wuaze.com/ |
| `SPIN_CYCLE_URL` | [Spin Cycle demo](https://spin-cycle-three.vercel.app/) |
| `KORR_URL` | [KORR Windows release](https://github.com/MrKifayath/KORR/releases/latest) |
| `CLOSEXPAY_DASHBOARD_URL` | No external link |
| `CLOSEXPAY_INVOICING_URL` | No external link |
| `FINMATRIX_DASHBOARD_URL` | No external link |

The five public destinations work with or without overrides. Only set dashboard or invoicing variables for approved public demos. Leave them empty for private systems. Each project uses the same destination throughout its page. The Proof icon opens external sites in a new tab. Forma 75 has a click-to-play film. Casa Sole uses the gallery, four residence stills and the live demo link.

`SITE_URL` and `BASE_URL` are browser test settings only. Neither configures Zill's production domain. The default test origin is `http://127.0.0.1:3138` and `BASE_URL` takes priority for `pnpm test`. Skip both in deployment settings.

## Verification

Run `pnpm check`, `pnpm lint` and `pnpm build`. With Chrome installed and the site running at the configured address, run `pnpm test` and `pnpm test:launch`. The latter checks the branded 404 on unknown paths, the sitemap, metadata, mobile widths, service enquiries, finance cases, film loading and carousel wrap. A production preview can be started with `pnpm start --hostname 127.0.0.1 --port 3138` after building. Stop any development server on that port first.

The active browser suite is [tests/zill.mjs](tests/zill.mjs). Older Sunlight scripts and studies are archived locally. Use `?motion=reduce` or `?motion=full` for temporary motion overrides.

## Artwork

Run `node scripts/zill-assets.mjs` after changing the homepage source artwork. The generated files in `public/zill/media` are checked in, so deployments do not require an image preparation step. Keep the gallery dimensions in sync with the texture size in `app/zill/optics.ts`. The script checks the decoded hero field against its original pixels.

The Work menu and carousel include all eight projects. To rebuild the KORR cover, run `node scripts/korr-cover.mjs` followed by `node scripts/zill-assets.mjs`. To regenerate finance screenshots and covers, run `node --env-file=.env.local scripts/finance-assets.mjs "<portfolio>/public/images"` before `node scripts/zill-assets.mjs`. Only the smaller watermarked cover images are public files. The script also generates eight encrypted 1800px watermarked WebP previews. Keep the source captures outside the repository. Inspect every new image for sensitive content and update the dimensions in projects.json. The image endpoint rejects normal direct navigation and requests from other websites. It allows same-origin display without signing in, so a visitor can still save a rendered copy. Never rely on a watermark or browser headers to protect confidential material.

## Editing

- [Homepage](app/page.tsx), [opening and work](app/zill/Opening.tsx), [snapping](app/zill/workMotion.ts), [WebGL](app/zill/optics.ts) and [shaders](public/zill)
- [Dock](app/zill/Dock.tsx), [services and studio](app/zill/Sections.tsx), [homepage services](app/zill/services.ts), [service pages](app/services/offerings.ts) and [styles](app/zill/site.css)
- [Project content](projects.json) and [case studies](app/work)
- [Enquiry animation](app/zill/ProjectMenu.tsx) and [draft](app/enquire/Draft.tsx)

Search indexing remains disabled pending release. The local archive, review captures, local environment values and separate client project repositories are excluded from Git.
