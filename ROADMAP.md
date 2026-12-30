# Zill Studios — launch and improvement checklist

## P0 · Before public launch

- [ ] **Enable real enquiries.** The form currently reviews and copies a local draft. Confirm the inbox, sender domain, retention policy and privacy copy. Test delivery, failure recovery and replies using the plan below.
- [ ] **Verify demo destinations.** Set `FORMA_URL` and `CASA_SOLE_URL` in the deployment environment if the live demos are ready. Otherwise approve the embedded films as the destination. Confirm the existing Crumb & Co. link and the KORR release link.
- [ ] **Approve project content.** Confirm credits, image permissions and client approval for the dashboard examples. Check screenshots for customer data. Keep concept labels visible. Replace review placeholders with approved Studio and process imagery.
- [ ] **Prepare publication.** Verify the production domain, HTTPS, headers, canonical URLs, social previews, page titles, sitemap and error pages. Search indexing is disabled in `app/layout.tsx`. Enable it only after release approval.
- [ ] **Check project return links.** The Back to work links for several cases target old per-project homepage fragments. The Zill carousel uses `#work`. Restore the correct project selection and test refresh, Back and direct entry for all eight cases.

## P1 · Next design and interaction pass

- [ ] **All Projects** is the next design exploration. Compare desktop and mobile concepts for `/work` using all eight real projects. Keep the approved Contact Sheet in the dock. Check navigation into a case and back to the original scroll position.
- [ ] **Service pages.** Review the overview and all six deep links with the details expanded. Decide whether to give each service its own deliverables, example work and timeline beyond the shared grid. Check long headings, the last row and the on-screen keyboard on small phones.
- [ ] **Motion and accessibility.** Check physical iOS Safari, Android Chrome and a precision trackpad. Verify inertia, direction changes, a tall Services grid, browser toolbar resizing, direct links, reduced motion and the Studio shrink. Test keyboard focus across the layered pages, screen reader labels, contrast on glass, 200% zoom and the form's close and return behaviour.
- [ ] **Visual consistency.** Align the older project pages and standalone enquiry page with the current typography, spacing and navigation. Explore dark mode after the light design is approved.

## P1 · Performance

A local Chrome run at 1280 × 800 requested 31 distinct production files totalling 5,500,938 bytes within about four seconds of opening the homepage, before scrolling. This counts file sizes on disk. CDN compression, network overhead, cache and real device timing are outside this measurement.

- [ ] **Start with Spin Cycle.** `public/art/spin-cycle/jacket.webp` accounts for 2,666,534 bytes, about 48% of that sample. Generate a smaller cover for the 500 × 644 gallery texture and dock thumbnail. Preserve the full-resolution case image and compare sharpness at high pixel density.
- [ ] **Defer below-the-fold work.** The homepage creates three WebGL surfaces. Profile shader compilation, image decoding and GPU memory. Load gallery and contact assets shortly before they enter view. Include the Studio and Discover images in the comparison.
- [ ] **Measure on devices.** Record initial load, largest contentful paint, input latency, layout shifts and dropped frames on a throttled phone and desktop. Recheck the same scroll path after each change. Check WebGL context loss and the static fallback.
- [ ] **Audit film loading.** Casa Sole is about 24 MB and Forma is about 3.7 MB on disk. Verify that case pages load posters first and only transfer the necessary video when requested.

## P2 · Maintenance

- [ ] Move obsolete Sunlight studies, styles and tests out of the production import path after checking dependencies. Keep reusable case-study components. Retire query-string design experiments once the review is complete.
- [ ] Add CI for lint, TypeScript, production build and Chrome smoke tests. Include visual comparisons for narrow screens, no WebGL and reduced motion. Verify the site from a clean checkout with only the documented environment values.

## Implemented

- [x] Zill identity, Contact Sheet dock, service directory, deep links and local draft review.
- [x] Services and Studio land at the halfway crossing. Reverse scrolling returns to the last visible Services screen on tall grids. Added regression coverage for fast wheel input and immediate reversal.
- [x] Sunlight-compatible case URL settings and an example environment file. Real environment files remain untracked.

## Enquiry delivery plan

1. Keep the existing form, review and edit steps on the studio site. Add a separate Send enquiry action only when delivery is ready. A hosted form is a fallback if the site moves to static-only hosting.
2. Validate the fields in a Next.js server handler, limit request size and submission rate, filter spam and prevent duplicate sends on retry. Avoid logging the message or email address.
3. Use a transactional email service behind that handler. Verify a studio-owned sender domain, keep the API key on the server and send to a fixed studio inbox. Use the validated visitor address for replies. Review privacy wording and the form-action policy.
4. Keep drafts intact on failure, offer retry and show success after provider acceptance. Test real inbox receipt, replies, duplicate clicks, timeouts and bounced mail before launch.
