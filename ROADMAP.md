# Zill Studios launch and growth roadmap

**First milestone** — Serve the approved portfolio at https://zill.website over HTTPS, then submit its sitemap to Google and Bing. Measure success by relevant project enquiries and the searches that lead to them.

## Release checks

- [x] Add a dark, responsive 404 with links home and to Selected work. Check unknown page, service and project routes.

- [x] Move unused Sunlight components, scene code and unused public exports to the local archive. Remove the unused Three.js dependency.
- [x] Start fresh visits in full motion. Show a delayed Zill mark when the glass renderer needs extra time and let the page open with a static fallback if necessary.
- [x] Keep full-resolution dashboard and invoice sources outside Git and the public site. Store only encrypted, watermarked preview copies on the server. Public menu art and social cards contain smaller marked crops.
- [ ] Check permission for every visible detail. Visitors can capture rendered previews. Keep any confidential material offline.
- [ ] Store the existing ZILL_PREVIEW_KEY in the hosting secret settings for each trusted deployment. Verify the three finance pages on the host before directing traffic there.

- [x] Run production-build QA in Chrome on desktop, tablet and emulated phones, including narrow portraits and landscape. Both browser suites, TypeScript, lint, the production build and whitespace checks passed. Check physical devices separately.
- [x] Make Forma 75 the first Selected work item on a fresh visit. Restore a specific project when a link includes `?pick=`.
- [x] Centre the project gallery images and use the original artwork for gallery details. Keep the full screenshot visible for finance projects. Tighten the controls in landscape and refresh the short-phone Services and Studio layouts.
- [x] Confirm both KORR comparison layers appear on desktop and phone, check keyboard slider control and use the original editor capture in the identity section.
- [x] Replace Casa Sole imagery with 2400 × 1350 captures. Refresh Spin Cycle embroidery and booking and Forma 75 product and assembly pages from the live sites. Keep the native renders for Forma close-ups.

- [x] Update KORR with a dedicated black and yellow cover, lossless editor captures and closer step views. Keep the full capture accessible for each step.
- [x] Show Crumb & Co. detail photos and web screens at their own aspect ratio, using the supplied images directly. Replace the portrait with the higher-resolution original.
- [x] Remove the Casa Sole player, archive the WebM and MP4 outside the public site, and link the chapter to the four residence stills.
- [x] Use the same full screenshot throughout the CloseXPay, invoicing and FinMatrix opening motion. Share the thumbnail crop coordinates with the renderer.
- [x] Owner confirmed approval of the demo screens, project names and invoicing claim of more than 30 merchants.
- [x] Owner added the Vercel firewall rule for contact submissions.
- [ ] Check remaining credits and distinguish client deadlines from completion dates.
- [ ] Check a real iPhone and Android phone for gallery swipes, the Work pill, scroll snapping and the contact form with the keyboard open. A hosted preview can be used for this pass before production.
- [x] Check the prospective file list. The local environment, private references, working captures and archive are ignored. Only `.env.example` is listed among environment files.
- [x] Verified an isolated production build from tracked and non-ignored files using the frozen lockfile and no local secrets. Verified that production redirects alternate viewer studies to canonical cases. Ran the local browser suites with the preview key configured.

### Future releases

Review staged routes, media, sealed previews and tests for private content. Publish to `main` on `MrKifayath/zill`. Once Vercel is connected, changes to `main` can trigger a production deployment.

## Launch status

| Item | Status | Next action |
| --- | --- | --- |
| GoDaddy domain | Purchased. Live routing still needs verification. | Connect both hostnames to the production host, then verify TLS and redirects. |
| Google submission and Search Console | Domain property verified through GoDaddy by the owner. Initial reports processing. | Keep the TXT record. Submit the production sitemap after launch. |
| Bing Webmaster Tools | Imported, sitemap successful | Monitor indexing. |
| XML sitemap | 20 production URLs verified | Recheck Google’s fetch report. |
| Open Graph and X cards | Built and checked locally on all 19 pages | Test live previews. Each finance case has its own demo cover. |
| IndexNow | GitHub Actions after Vercel success on main | Run node scripts/indexnow.mjs for a dry run. The first run or a cache miss checks and submits all canonical pages. Later runs compare text, links, media URLs and metadata. |
| Microsoft Clarity | Optional, not installed | Consider a limited usability study after launch. |
| Resend | Domain setup reported complete. Server handler implemented and mock tested. | Owner sets production credentials at deployment. Verify delivery and replies. |

## P0 · Deployment and discovery

### Before deployment

- [x] The owner verified the zill.website domain property in Google Search Console through GoDaddy. Keep the verification TXT record.
- [ ] Connect `zill.website` and `www.zill.website` in the hosting dashboard. Use its exact website DNS targets. Preserve Resend and verification records. Redirect HTTP and www permanently to the HTTPS apex, preserving paths and queries.
- [ ] Owner sets `RESEND_API_KEY` and `CONTACT_TO` in production at build and runtime. Check the sender domain in Resend, privacy copy, retention and host-level rate limits. Local builds can remain in draft mode.
- [ ] Set `ZILL_INDEXING=true` only for the approved production build and redeploy. Keep previews unindexed. The default local build emits `noindex, nofollow`.

### Verify live before submitting

- [ ] Confirm a valid certificate and HTTP 200 for the homepage, eight case studies, the service directory, nine service pages, `/robots.txt` and `/sitemap.xml`. Check a missing page returns 404.
- [ ] Inspect the rendered HTML for unique titles and descriptions, clean canonical URLs, indexable public pages, organisation data on the homepage and working project links. Keep enquiry drafts and 32 viewer study routes out of search. Check that `?pick` variants point to the clean homepage.
- [ ] Check that robots.txt advertises the production sitemap. Confirm it contains only approved canonical pages with successful responses. Leave fragments and preview routes out.
- [ ] Test shared links in LinkedIn and messaging apps. Verify images load and crop cleanly. Check the three demo covers in shared previews.
- [ ] Send an approved test enquiry from desktop and phone. Confirm inbox receipt, Reply-To, error recovery and duplicate protection. Confirm the review step never sends automatically.

### Launch day

- [ ] In Search Console, submit `https://zill.website/sitemap.xml`. Use URL Inspection on the homepage and one representative case, then request indexing if appropriate. This is the Google submission step. [Google guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
- [ ] In [Bing Webmaster Tools](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), import the verified Search Console property or verify directly. Confirm the sitemap is present and submit it if missing.
- [ ] Record the deployment date, sitemap status and first indexing checks. Recheck coverage and exclusions after one week. Submission does not guarantee indexing or rankings.

## P1 · First month of qualified traffic

1. **Week 1 — Establish a baseline.** Track Google and Bing queries, impressions, clicks and landing pages weekly. Separately count genuine enquiries and qualified leads. Avoid sending form text or email addresses to analytics.
2. **Week 2 — Review service queries.** Check which of the nine service pages attract relevant impressions. Compare website design, interactive websites and online stores. Keep their positioning distinct and link to relevant examples.
3. **Week 3 — Publish proof of expertise.** Use Crumb & Co. to explain budget-conscious branding and packaging. Share a short design breakdown with a direct case-study link. Add software and dashboard work after permission and redaction checks. Seek credited links from real collaborators.
4. **Week 4 — Review demand.** Identify relevant queries with impressions and low clicks. Refine the corresponding titles and copy, then compare the next 28 days. Choose the next service page based on demand and lead quality.

## P2 · Optional tools

- **[IndexNow](https://www.indexnow.org/documentation.html)** alerts participating engines to added, edited or deleted URLs. Check for host support first. If worthwhile, verify a hosted key and notify only changed canonical URLs after successful production releases. Keep the sitemap and Search Console.
- **[Microsoft Clarity](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking)** can help investigate missed gallery controls, scroll friction and form abandonment. Start with a specific question. Review consent and privacy requirements, exclude the enquiry page and mask both the home contact sheet and rendered draft. Test masking with dummy data. Review the content security policy before enabling any script or collection endpoint. Compare mobile performance before and after. No tracker is enabled by this roadmap.

## P1 · Next design and interaction pass

- [x] **Service pages.** Six homepage tiles link to full service pages. The directory also covers dashboard design, interactive websites and e-commerce. Each service has its own process, project links, FAQs, enquiry selection, metadata and Service schema.
- [ ] **Motion and accessibility.** Check physical iOS Safari, Android Chrome and a precision trackpad. Verify inertia, direction changes, a tall Services grid, browser toolbar resizing, direct links, reduced motion and the Studio shrink. Test keyboard focus across the layered pages, screen reader labels, contrast on glass, 200% zoom and the form's close and return behaviour.
- [ ] **Visual consistency.** Align the older project pages and standalone enquiry page with the current typography, spacing and navigation. Explore dark mode after the light design is approved.

## P1 · Performance

Local production Lighthouse scored 87 on mobile and 98 on desktop with inline previews. Mobile total blocking time was 50 ms and largest contentful paint was 3.7 s. Three earlier runs without previews scored 89 on mobile and 98–99 on desktop, but cold links could open with missing images. Keep testing on the deployed domain and physical devices.

An earlier local 1280 × 800 Chrome sample before gallery preloading transferred 375,416 bytes on a fresh homepage visit. No project cards or menu thumbnails were requested before interaction. Check the deployed site on mobile data before treating this as a field result.

The first loading pass reduced the local production sample from 31 files and 5,500,938 bytes to 18 files and 802,047 bytes (85.4% smaller). The comparison uses distinct files requested by Chrome at 1280 × 800, about four seconds after opening the homepage without interacting. The counts use sizes on disk. CDN compression, network overhead, cache and real device timing are outside this measurement.

The eight-project production preview transferred 379,535 bytes in 19 requests on the homepage with cache disabled, including the document. This is transferred size, measured separately from the earlier disk-size comparison. In local Chrome, largest contentful paint took 0.98 s at 1280 × 800. At 390 × 844 with 4× CPU slowdown, 1.6 Mbit/s download and 80 ms latency, three samples took 3.40, 1.90 and 2.30 s. Cumulative layout shift stayed below 0.001. Repeat on real phones and the production host before drawing conclusions about field performance.

- [x] Use 500 × 644 gallery textures and dedicated menu thumbnails. The Spin Cycle gallery image now uses 59,816 bytes. Its 2,666,534-byte source remains available to the case study.
- [x] Encode the refraction field losslessly and verify decoded pixels. The texture is now 58,350 bytes, down from 487,585.
- [x] Decode the first three phone covers or five desktop covers during the intro. Start Studio photos during the opening or immediately on navigation. Initialize the gallery on intent or scroll and the contact shader on approach.
- [x] Keep matching image previews on direct Work and Studio links while the larger files load. Test with scripts and full images blocked.
- [x] Test slow and fast trackpad swipes with the pointer stationary through Services and Studio in both directions.
- [x] **Fallbacks.** The launch suite checks WebGL context loss and restoration in the gallery and verifies the homepage without WebGL.
- [ ] **Measure on devices.** Record loading, input latency, layout shifts and dropped frames on physical phones and desktop after deployment. Recheck the same scroll path after each change.
- [x] **Film loading.** The Casa Sole files (8.3 MB WebM and 23.9 MB MP4) are archived locally. This reduces deployed storage by 32.2 MB. They were previously requested only on play. Forma 75 retains a 2.0 MB WebM and a 3.7 MB fallback, with a poster and on-demand playback.
- [x] **Opening and gallery.** Preload Inter, the hero texture, the shader and the first visible cards. Defer the loading mark and skip redundant WebGL draws. Removed the legacy scene controller and stage stylesheet from the root layout.

## P2 · Maintenance

- [ ] Add CI for lint, TypeScript, production build and Chrome smoke tests. Include visual comparisons for narrow screens, no WebGL and reduced motion. Verify the site from a clean checkout with only the documented environment values.

## Implemented

- [x] Zill identity, Contact Sheet dock, service directory, deep links and local draft review.
- [x] Services and Studio land at the halfway crossing. Reverse scrolling returns to the last visible Services screen on tall grids. Added regression coverage for fast wheel input and immediate reversal.
- [x] Sunlight-compatible case URL settings and an example environment file. Real environment files remain untracked.

- [x] Verified the five public project destinations and selected card restoration. All eight projects have gallery entries, cases and individual previews. Private systems have no default external link.
- [x] Added server-side Resend delivery with review, validation, retry protection and draft fallback.
- [x] Generated local SEO metadata, social tags, organisation data, robots.txt and the 19-URL sitemap.
