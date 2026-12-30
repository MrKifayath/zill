# Behind the build

Open [the process section](http://127.0.0.1:3100/#process) on the local preview. Run `pnpm build` and then `pnpm start --hostname 127.0.0.1 --port 3100` to restart it. Run `pnpm test:process` with the server running. The local [screenshot gallery](review/process/index.html) and [motion recording](review/process/Behind-the-Build.mp4) are review artifacts outside the site.

## Implementation

- [Sections](app/Sections.tsx) places the process between Services and Studio. The former keyboard artwork and its controls were removed from [pages.css](app/pages.css) and [movement.css](app/movement.css).
- [BehindTheBuild](app/process/BehindTheBuild.tsx) handles the pinned interval, comparison, direct selection, keyboard and pointer capture. The page retains its existing wheel controller. Each quarter of the rail is a click target. Dragging interpolates the fill and settles on the nearest quarter. The comparison maintains a separate value for the lifetime of the page.
- [Sequence](app/process/sequence.ts) blends the responsive positions of adjacent artwork, using a single moving frame and continuous opacity. The text reveal and progress line follow that same blend. A change in direction starts from the current frame.
- [DiscoverLens](app/process/DiscoverLens.tsx) samples a duplicate of the live headline at the current font size. It remaps the channels independently across the angled bevel. The original text remains readable without canvas.
- [Section styles](app/process/process.css) control the desktop, portrait and short landscape arrangements, transitions, proof alignment and reduced motion.
- [Glass renderer](app/glass.ts) accepts an optional material for the [offline rendering script](scripts/render-process.mjs). Run `node scripts/render-process.mjs` in a WebGL-capable Chrome environment to regenerate the pair after changing the hero. The site loads two matched WebPs, so the divider needs no WebGL.
- [Process tests](tests/process.mjs) and [package scripts](package.json) cover both sliders, keyboard and emulated touch, movement in and out of the section, reduced motion and all four layouts at 1440 × 900, 1024 × 768, 390 × 844 and 360 × 740.

## Art direction and handoff

The Figma layouts and the local Concept B board informed the composition. The continuous rail and the lens follow the glass reference. The small supplied stage images are studies. None of those crops or entire boards are in the page.

The [workspace artwork](public/process) is newly generated for this preview. The printed and mobile designs use the live headline lettering and the site's [torus poster](public/art/torus.png), which matches the supplied torus reference. The proof is a stylized sample of the hero, without navigation or interactive controls.

For a final photographic pass, supply the following full-resolution originals with consistent lighting from upper left and a powder-blue tabletop.

- **Discover** needs a 2400 × 1600 or larger graphite study, subtle construction marks, web wireframe below, yellow tab upper right and pencil lower right.
- **Design** needs a matching tracing-paper photograph with the measured blue drawing, two pigment swatches and clear ruler.
- **Launch** needs a blank phone and print layout, at least 2400 × 1600, with clear corners and a separate glass sample. Adjust the two surface transforms to the new photograph.
- **Develop** currently inherits the hero shader's approximation of glass and ground light. For optical fidelity beyond the live material, render both passes from the same camera at 2400 × 1800 or larger, with identical framing and silhouette, an unmarked wire pass, and a glass pass with physically traced refraction, shadows and caustics. The divider is drawn in the browser.
