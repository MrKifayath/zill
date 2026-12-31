// A title frame based on the editor wordmark, yellow trim handles and matte edges.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const bands = Array.from({ length: 54 }, (_, i) => {
  const t = i / 53;
  const d = `M-180 ${345 - 660 * t} Q170 ${680 - 500 * t} 705 ${254 - 610 * t} T1600 ${150 - 300 * t} T2160 ${-60 - 170 * t}`;
  return `<path d="${d}" opacity="${0.96 - 0.74 * t}" stroke-width="${3 + 5 * t}"/>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
<defs>
  <radialGradient id="ink"><stop stop-color="#262832"/><stop offset="1" stop-color="#0e0e12"/></radialGradient>
  <linearGradient id="gold"><stop stop-color="#58513a"/><stop offset=".34" stop-color="#ffd500"/><stop offset=".57" stop-color="#ffea65"/><stop offset="1" stop-color="#ffb200"/></linearGradient>
  <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path fill="#e1e1ff" opacity=".036" d="M0 0h16v16H0zM16 16h16v16H16z"/></pattern>
  <g id="lines" stroke="url(#gold)" fill="none">${bands}</g>
  <path id="r" d="M0 0h84q34 0 34 33v6q0 27-31 30l34 35H86L53 70H25v34H0ZM25 23v24h57q11 0 11-12t-11-12Z"/>
</defs>
<rect width="1920" height="1200" fill="url(#ink)"/>
<path d="M0 0H1250L670 1200H0Z" fill="url(#grid)"/>
<use href="#lines" transform="translate(0 38)"/>
<use href="#lines" transform="translate(1920 1200) rotate(180)"/>
<g transform="translate(678 468) scale(1.04)" fill="#fcfcfc" fill-rule="evenodd">
  <path fill="#ffd700" d="M20 74 82 0h38L71 50l52 54H87L55 71Z"/>
  <path d="M0 0h25v64l12-13h36L18 104H0Z"/>
  <path d="M164 0h67q29 0 29 29v46q0 29-29 29h-67q-29 0-29-29V29q0-29 29-29Zm5 23q-9 0-9 9v40q0 9 9 9h57q9 0 9-9V32q0-9-9-9Z"/>
  <use href="#r" x="282"/><use href="#r" x="420"/>
</g></svg>`
  .replaceAll(' href=', ' xlink:href=')
  .replace('<svg ', '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ');
const output = await sharp(Buffer.from(svg)).webp({ quality: 87, effort: 5 }).toBuffer();
await writeFile('public/art/korr-cover.webp', output);
