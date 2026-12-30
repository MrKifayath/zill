// Regenerate the two matched comparison plates with node scripts/render-process.mjs.
// The headless renderer imports the same shader, camera and mesh as the hero.
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import ts from 'typescript';
import sharp from 'sharp';

const wire = `
  varying vec3 N, world;
  varying vec4 optical;
  void main() {
    vec3 n=normalize(N);
    float facing=abs(dot(n,normalize(cameraPosition-world)));
    float rim=abs(optical.z);
    vec2 uv=vec2(atan(optical.y,optical.x)*8.91268,acos(clamp(rim,0.,1.))*14.);
    vec2 fw=max(fwidth(uv),vec2(.0001));
    vec2 d=abs(fract(uv+0.5)-0.5)/fw;
    float mesh=(1.-smoothstep(.2,1.15,min(d.x,d.y))) * (1.-smoothstep(.18,.58,max(fw.x,fw.y)));
    float edge=1.-smoothstep(.012,.07+fwidth(rim)*.85,rim);
    float contour=1.-smoothstep(.02,.2,facing);
    float shadow=.21*pow(1.-rim,2.)+.09*(1.-optical.x);
    vec3 paper=mix(vec3(.964,.979,.988),vec3(.49,.55,.62),shadow+.22*contour);
    float ink=clamp(mesh*.34+edge*.73+contour*.35,0.,.95);
    gl_FragColor=vec4(mix(paper,vec3(.085,.15,.2),ink),1.);
  }`;

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const files = {
    glass: 'app/glass.ts',
    flight: 'app/flight.ts',
    illumination: 'app/illumination.ts',
    optics: 'app/optics.ts',
    easing: 'app/easing.ts',
    'three.module.js': 'node_modules/three/build/three.module.js',
    'three.core.js': 'node_modules/three/build/three.core.js',
  };
  await page.route('**/*', async (route) => {
    const id = new URL(route.request().url()).pathname.slice(1);
    if (!id)
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
      });
    if (!files[id]) return route.abort();
    const src = await readFile(files[id], 'utf8');
    const body = id.endsWith('js')
      ? src
      : ts.transpileModule(src, {
          compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
        }).outputText;
    await route.fulfill({ body, contentType: 'text/javascript' });
  });
  await page.goto('http://process.local/');
  await mkdir('public/process', { recursive: true });
  for (const name of ['wire', 'glass']) {
    const plate = await page.evaluate(
      async ({ wire, name }) => {
        const { gpu } = await import('/glass');
        const { floor } = await import('/optics');
        const canvas = () => document.createElement('canvas');
        const c = canvas(),
          gl = c.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
        if (!gl) throw Error('WebGL 2 is required for the offline render');
        const renderer = gpu(c, gl, 42, name === 'wire' ? wire : undefined);
        const view = {
          width: 760,
          height: 570,
          cx: 379,
          cy: 243,
          open: 1,
          fold: 1,
          press: 0,
          pitch: -0.68,
          yaw: 0,
          spin: 0,
          roll: 0.35,
          distance: 6420,
          focal: 6240,
        };
        renderer.size(view.width, view.height, 3);
        renderer.draw(view);
        const out = canvas();
        out.width = c.width;
        out.height = c.height;
        const ctx = out.getContext('2d');
        ctx.scale(3, 3);
        const sky = ctx.createLinearGradient(0, 0, 150, 570);
        sky.addColorStop(0, '#bfdcf3');
        sky.addColorStop(1, '#d8edfb');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 760, 570);
        const shadow = canvas();
        floor(shadow)(view, 1, 1);
        ctx.save();
        if (name === 'wire') {
          ctx.filter = 'grayscale(1)';
          ctx.globalAlpha = 0.35;
        }
        ctx.drawImage(shadow, -17, 381);
        ctx.restore();
        ctx.drawImage(c, 0, 0, 760, 570);
        renderer.dispose();
        return out.toDataURL();
      },
      { name, wire },
    );
    const result = await sharp(Buffer.from(plate.split(',')[1], 'base64'))
      .resize(1824)
      .webp({ quality: 95, effort: 5 })
      .toFile('public/process/' + name + '.webp');
    console.log(name, result.size);
  }
} finally {
  await browser.close();
}
