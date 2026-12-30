# Zill Studios

Independent design and development studio. This Next.js app contains the homepage, eight project pages, a services directory and a local enquiry draft. See [the launch checklist](ROADMAP.md) for remaining work and performance measurements.

## Local preview

Use Node 22.13 or newer and pnpm 10.27.0. From the repository root run the following commands in PowerShell. Keep an existing local environment file if you already have one.

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
pnpm dev --hostname 127.0.0.1 --port 3138
```

Open [the homepage](http://127.0.0.1:3138/). The bottom dock links to individual projects and service pages. Try [the Services overview](http://127.0.0.1:3138/services) and [a preselected service](http://127.0.0.1:3138/services/websites). The contact form reviews and copies a draft locally. It does not deliver messages.

## Environment

Zill keeps the Sunlight case-study URL variables. Copy [.env.example](.env.example) for local development. Configure public demo URLs in the hosting project's build environment and rebuild after changing them. These URLs appear in the rendered links. Never put credentials in them. Local environment files are ignored.

| Variable | When unset |
| --- | --- |
| `FORMA_URL` | Local demo on port 4186 during development, embedded film in production |
| `CASA_SOLE_URL` | Local demo on port 3200 during development, embedded film in production |
| `CRUMB_AND_CO_URL` | Existing Crumb & Co. website at https://crumbandco.wuaze.com/ |
| `SITE_URL` | Browser test target defaults to http://127.0.0.1:3138. The legacy Zill override `BASE_URL` takes priority. |

## Verification

Run `pnpm check`, `pnpm lint` and `pnpm build`. With Chrome installed and the site running at the configured address, run `pnpm test`. A production preview can be started with `pnpm start --hostname 127.0.0.1 --port 3138` after building. Stop any development server on that port first.

The active browser suite is [tests/zill.mjs](tests/zill.mjs). Older Sunlight scripts and studies are retained for reference. They target earlier layouts. Use `?motion=reduce` or `?motion=full` for temporary motion overrides.

## Editing

- [Homepage](app/page.tsx), [opening and work](app/zill/Opening.tsx), [snapping](app/zill/workMotion.ts), [WebGL](app/zill/optics.ts) and [shaders](public/zill)
- [Dock](app/zill/Dock.tsx), [services and studio](app/zill/Sections.tsx), [service content](app/zill/services.ts) and [styles](app/zill/site.css)
- [Project content](projects.json), [All Projects](app/work/page.tsx) and [case studies](app/work)
- [Enquiry animation](app/zill/ProjectMenu.tsx) and [draft](app/enquire/Draft.tsx)

Search indexing remains disabled pending release. Private studies, local environment values, generated previews and separate client project repositories are excluded.
