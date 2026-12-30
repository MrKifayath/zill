import type { View } from './ring';
import { ease } from './easing';
import { flightPath, socket } from './flight';

// Project the lens rims on the CPU when the browser cannot create a WebGL context.
// Draw individual glass sections in depth order so tilting still reveals occlusion.
export function software(canvas: HTMLCanvasElement, count: number) {
  const route = new Float32Array(count * 4);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The canvas renderer is unavailable');
  return {
    size(w: number, h: number, d: number) {
      canvas.width = w * d;
      canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.lineJoin = 'round';
    },
    draw(s: View) {
      ctx.clearRect(0, 0, s.width, s.height);
      const { sin, cos, PI } = Math;
      const a = s.pitch,
        b = s.yaw,
        c = s.roll;
      function project(x: number, y: number, z: number) {
        const m = x * cos(b) + z * sin(b),
          n = z * cos(b) - x * sin(b);
        const v = y * cos(a) - n * sin(a),
          depth = y * sin(a) + n * cos(a);
        const k = s.focal / Math.max(1, s.distance - depth);
        return {
          x: s.cx + (m * cos(c) - v * sin(c)) * k,
          y: s.cy - (v * cos(c) + m * sin(c)) * k,
          depth,
        };
      }
      // Follow the same canted centerline and bent rim as the vertex shader.
      const fins = Array.from({ length: count }, (_, i) => {
        if (s.origin) flightPath(s, i, count, route);
        const at = i * 4;
        const flight = s.origin ? route[at+2] : 1;
        const join = ease((flight-.7)/.3);
        const bloom = ease(flight/.76);
        const tangent = route[at+3];
        const angle = flight < 1 ? socket * 2 * PI / count : i * 2 * PI / count + s.spin;
        const rx = cos(angle), ry = sin(angle);
        const size = 133 - 4 * s.press * (1 + cos(2 * angle + s.spin * 3));
        const tilt = Math.min(0.67, Math.max(0, -s.pitch * 1.25));
        const ct = cos(tilt), st = sin(tilt), lean = tilt / 0.67;
        const c2 = cos(2 * angle), s2 = sin(2 * angle), c3 = cos(3 * angle), s3 = sin(3 * angle);
        const inner = (46.2 + 60.09*rx + 44.97*ry - 13.79*c2 - 10.72*s2 + 2.72*c3 + .99*s3) * PI/720 + .198;
        const middle = (-25.36 + 55.87*rx + 41.88*ry - 1.91*c2 + .89*s2 + 4.89*c3 + 1.19*s3) * PI/720 + .245;
        const outer = (-63.73 + 24.25*rx + 30.46*ry - 1.49*c2 + 10.77*s2 + 5.31*c3 + .32*s3) * PI/720 + .142 + .023*rx;
        const narrow = Math.max(0, -.25*rx - .968*ry);
        const pinch = .148 * narrow ** 6;
        // Mirror the outward roll and the two narrowed joins in glass.ts.
        const outward = ease((rx - .16*ry + .25) / .5);
        const roundness = ease((rx + .15*ry - .23) / .75) * (1 - .66*outward);
        const joint = .158*rx + .987*ry;
        const joinWidth = 1 - .68*Math.max(0, -joint)**8 - .42*Math.max(0, joint)**9;
        const pad = .125*narrow**8 + .072*Math.max(0, joint)**8;
        const root = .13*joint**8;
        const bias = ease((rx - .09*ry + .78) / 1.58);
        const bridge = 52*outward*(1-outward)*(ry > 0 ? 3.6 : 2.2)*ry;
        const headOn = 1 - tilt / .67;
        const inside = .21 * Math.max(0, -rx) - .075*Math.max(0, rx) + .169 * headOn;
        const fan = Math.max(0, -.703*rx + .711*ry) ** 3;
        const trim = .093*fan - .021 - .103*Math.max(0, rx) + outward*(.145-.115*Math.max(0,-ry));
        const curl = .128 - .239*rx + .086*ry + (.23 + .131*rx) * headOn;
        const tail = .039 - .021*ry - .047*rx + .043*fan - .149*Math.max(0, rx)
          + .425*Math.max(0, -ry)*Math.max(0, rx) + .024*narrow*narrow
          + outward*(.022+.072*ry-.065*Math.max(0,-ry)+.08*narrow*narrow);
        function rim(u: number, v: number) {
          const original = u;
          u += roundness * .334 * Math.max(u, 0) * u * (1 - u*u);
          const k = u * 1.28, t = .5 + .5*u;
          const lip = Math.min(u, 0) ** 2, tip = Math.max(u, 0) ** 2;
          const width = (.245 - .05*u + (.043 + .035*rx)*u*u + inside*lip - (pinch + trim)*tip)
            * joinWidth + pad*tip*tip + root*lip*lip;
          const bend = middle + .5*k*(outer-inner + k*(inner + outer - 2*middle));
          const sweep = (.076 - .05*rx + .008*ry)*u*u*u + (.55*inside - curl)*lip - (.18*pinch + tail*tip)*tip;
          const d = 251 + size*u;
          const a = angle + bend - sweep - width*v - bias*(.41-.09*u-.185*u*u);
          const flare = 23 * lean * Math.max(0, -.82*cos(a) - .572*sin(a)) ** 6;
          const r = d + 6 - 5*u + flare*t;
          const x = r*cos(a) - 7.3*(1-t)*lean;
          const y = (r - lean*(53.5 - 13.5*u))*sin(a) + (2.9 - 3.9*t)*lean;
          const z = 68*(1-2*outward)*v + bridge;
          const end = project(x, y*ct - z*st, y*st + z*ct);
          if (!s.origin || join === 1) return end;
          const dx = original * (.077*s.origin.diameter*(1-bloom)+89*bloom);
          const dy = -(v*(1.38+19.62*bloom)+12*bloom*original*original)*cos(.43*sin(flight*2*PI));
          const depth = 140*sin(flight*PI);
          const zoom = s.focal/(s.distance-depth);
          const px = s.cx + zoom*(route[at]+dx*cos(tangent)-dy*sin(tangent));
          const py = s.cy - zoom*(route[at+1]+dx*sin(tangent)+dy*cos(tangent));
          return { x:px+(end.x-px)*join, y:py+(end.y-py)*join, depth:depth+(end.depth-depth)*join };
        }
        const path = new Path2D();
        for (let j = 0; j <= 64; j++) {
          const phi = (PI * j) / 32;
          const point = rim(cos(phi), sin(phi));
          if (!j) path.moveTo(point.x, point.y);
          else path.lineTo(point.x, point.y);
        }
        path.closePath();
        return {
          path,
          depth: rim(0, 0).depth,
          start: rim(-1, 0),
          end: rim(1, 0),
          f: bloom,
        };
      });
      ctx.lineWidth = Math.max(0.8, (1.5 * s.focal) / s.distance);
      for (const { path, start, end, f } of fins.sort((l, r) => l.depth - r.depth)) {
        const g = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
        g.addColorStop(0, '#ffdf20');
        g.addColorStop(0.14, '#ffbd00');
        g.addColorStop(0.3, '#9f6200');
        g.addColorStop(0.48, '#ffd700');
        g.addColorStop(0.56, '#d89400');
        g.addColorStop(0.65, '#ffde07');
        g.addColorStop(0.75, '#ffec4a');
        g.addColorStop(0.93, '#ffca00');
        g.addColorStop(1, '#fff8a2');
        ctx.fillStyle = f === 0 ? '#ffbd00' : g;
        ctx.globalAlpha = 0.83 - 0.85 * f * (1 - f);
        ctx.fill(path);
        ctx.strokeStyle = f < 0.4 ? '#ecaf00' : '#fff486';
        ctx.globalAlpha = 0.92;
        ctx.stroke(path);
      }
    },
    dispose() {},
  };
}

// Projected caustic paths in model units. Start, end, half-width, relative
// energy and focus along the path. Adjacent facets form several split fans.
const beams = [
  [188, 158, 238, 259, 2.8, .72, .55],
  [211, 172, 298, 288, 3.1, .76, .64],
  [240, 173, 331, 281, 3.4, .82, .63],
  [279, 177, 401, 291, 3.3, .91, .63],
  [306, 180, 479, 305, 5.4, .89, .78],
  [327, 187, 570, 301, 8.7, .98, .78],
  [366, 173, 611, 290, 4, .84, .66],
  [409, 163, 676, 306, 11.5, .97, .63],
  [420, 160, 617, 263, 5.5, .84, .56],
  [456, 152, 738, 288, 11.5, .92, .72],
  [487, 140, 794, 281, 4.9, .96, .71],
  [500, 144, 843, 275, 10.5, .93, .42],
  [526, 132, 901, 249, 5.8, .93, .39],
  [545, 104, 836, 207, 8.6, .97, .5],
  [590, 102, 1002, 249, 18, .97, .79],
  [604, 91, 801, 172, 5.5, .81, .69],
  [610, 102, 772, 154, 8.4, .91, .47],
  [628, 75, 823, 147, 7.7, .93, .54],
  [633, 83, 1022, 186, 7.5, .98, .69],
  [670, 68, 932, 120, 8, .98, .41],
  [660, 41, 851, 74, 9.7, .96, .28],
  [684, 25, 812, 34, 10.4, .82, .27],
  [721, 11, 790, 16, 5.5, .49, .45],
];

// Precompute the varying cross-section once. A narrow caustic splits into
// two softer images as the beam spreads beyond its point of focus.
function caustic(focus: number, split: number) {
  const strip = document.createElement('canvas');
  strip.width = 256;
  strip.height = 64;
  const brush = strip.getContext('2d')!;
  const pixels = brush.createImageData(strip.width, strip.height);
  const gaussian = (x: number) => Math.exp(-x*x);
  for (let x = 0; x < strip.width; x++) {
    const t = x / 255;
    const taper = ease(t / .13) * ease((1 - t) / .37);
    const peak = gaussian((t - focus) / .164);
    const width = .115 + .38*t + .57*peak;
    const spread = 1.52 * split * (t - focus);
    for (let y = 0; y < strip.height; y++) {
      const v = (y - 31.5) / 12 - 1.24 * split * t * (1 - t);
      const core = gaussian(v / width);
      const flare = gaussian((v - spread) / (.44*width));
      const halo = gaussian(v / (1.85*width));
      const energy = (.67*core + .52*flare + .32*halo) * (.58 + .79*peak);
      const i = (x + y * strip.width) * 4;
      pixels.data[i] = 255;
      pixels.data[i+1] = 181 + 54*core + 20*peak;
      pixels.data[i+2] = 21 + 40*core + 47*flare + 49*peak;
      pixels.data[i+3] = 255 * taper * energy;
    }
  }
  brush.putImageData(pixels, 0, 0);
  return strip;
}

// The canvas is in model units. Position changes don't require a repaint.
export function floor(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const strips = beams.map((beam, i) => caustic(beam[6], Math.sin(i * 1.68) * 1.36));
  canvas.width = 1050;
  canvas.height = 305;
  let prior = NaN, priorFold = NaN;
  // Cache the penumbra separately so interaction only redraws the light paths.
  const shadow = document.createElement('canvas');
  shadow.width = canvas.width;
  shadow.height = canvas.height;
  const shade = shadow.getContext('2d')!;
  const soft = (x: number, y: number, w: number, h: number, r: number, color: string, alpha: number) => {
    shade.save();
    shade.globalAlpha = alpha;
    shade.translate(x, y);
    shade.rotate(r);
    shade.scale(w, h);
    const g = shade.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(0.46, color + 'ae');
    g.addColorStop(1, color + '00');
    shade.fillStyle = g;
    shade.fillRect(-1, -1, 2, 2);
    shade.restore();
  };
  // Cool skylight in the far shadow, warm transmitted light at contact.
  soft(251, 183, 279, 105, .28, '#fffeee', .97);
  soft(144, 183, 195, 37, .32, '#fffef4', .74);
  soft(408, 227, 430, 86, .135, '#507493', .34);
  shade.save();
  shade.beginPath();
  shade.moveTo(162, 129);
  shade.bezierCurveTo(147, 221, 221, 244, 351, 299);
  shade.lineTo(1050, 329);
  shade.lineTo(1050, 0);
  shade.lineTo(336, 0);
  shade.closePath();
  shade.clip();
  soft(597, 141, 566, 168, .08, '#5181a4', .77);
  soft(773, 109, 477, 114, .242, '#447da9', .56);
  soft(750, 45, 393, 45, .216, '#447ca5', .45);
  soft(604, 204, 480, 108, .012, '#4b6870', .44);
  soft(523, 193, 415, 116, -.13, '#ceaf6a', .65);
  soft(381, 214, 342, 63, .09, '#988b43', .63);
  soft(260, 194, 198, 61, .264, '#8a7d1c', .81);
  soft(282, 203, 129, 21, .19, '#654008', .91);
  soft(337, 206, 175, 46, .11, '#ffcf01', .78);
  soft(431, 202, 187, 51, .09, '#ffd214', .64);
  soft(362, 238, 178, 38, .112, '#6a6936', .35);
  soft(511, 180, 216, 44, .232, '#ffe95b', .44);
  soft(568, 148, 302, 84, -.151, '#fff16c', .54);
  soft(605, 131, 239, 65, -.217, '#fffbb6', .53);
  soft(387, 231, 116, 12, .5, '#ffdc33', .68);
  soft(324, 218, 81, 10, .68, '#ffe529', .77);
  soft(503, 180, 162, 23, .34, '#ffe558', .44);
  soft(693, 97, 211, 19, .177, '#fffbe7', .45);
  soft(739, 58, 157, 28, .04, '#ffffda', .4);
  shade.restore();
  soft(204, 233, 97, 15, .576, '#f3f7e5', .58);
  soft(266, 263, 145, 24, .41, '#c8e1ed', .66);
  soft(169, 213, 61, 17, .689, '#ffffee', .38);
  return (s: View, scale: number, opacity: number) => {
    canvas.style.opacity = String(opacity);
    if (opacity <= 0) return;
    const tilt = (s.pitch + 0.67) * s.fold;
    const foot = s.cy + scale * (345 + 45 * tilt - 28 * s.yaw - 9 * s.press - 6 * (1 - s.fold));
    // The foot moves towards the centre as the ring stands upright. Stretch
    // the penumbra around that contact point, preserving the resting pose.
    const upright = ease((tilt - 0.1) / 0.56);
    const span = scale * (1 + 0.21 * upright);
    const x = s.cx + scale * (-86 + 100 * s.yaw - 95 * tilt + 132 * upright - 33 * (1 - s.fold));
    canvas.style.transform =
      `translate(${x - 310 * span}px,${foot - 207 * scale}px) scale(${span},${scale})`;
    const phase = 5 * s.spin + 5 * s.yaw + 3 * tilt;
    if (Math.abs(phase - prior) < 0.028 && s.fold === priorFold) return;
    priorFold = s.fold;
    prior = phase;
    ctx.clearRect(0, 0, 1050, 305);
    ctx.save();
    ctx.filter = `blur(${1.6 + 8 * upright}px)`;
    ctx.drawImage(shadow, 0, 0);
    ctx.restore();
    for (const [i, beam] of beams.entries()) {
      const [u, v, x2, y2, spread, intensity] = beam;
      const power = intensity * ease((s.fold - 0.69 * i / (beams.length - 1)) / 0.31);
      if (!power) break;
      const pulse = Math.sin(phase + i * 1.67) - Math.sin(i * 1.67);
      const dx = x2 - u, dy = y2 - v;
      // Extend the far ends as the light fans out, keeping the near ends
      // tucked under the narrower footprint of the upright panes.
      const reach = upright * ease((u - 300) / 380);
      const length = Math.hypot(dx * (1 + .22*reach) + 118*reach, dy) * (1 + .053*pulse);
      const angle = Math.atan2(dy, dx + 118*reach) + .076*s.yaw + .024*pulse;
      const h = spread * (1 + .125*pulse);
      ctx.save();
      ctx.translate(u + 5*pulse - 118*reach, v + 2*pulse);
      ctx.rotate(angle);
      ctx.globalAlpha = power;
      ctx.drawImage(strips[i], 0, -h*2.667, length, h*5.334);
      if (i > 4 && i < 19) {
        ctx.rotate(-.056 + .017 * pulse);
        ctx.globalAlpha = power * (.43 + .26 * Math.cos(i));
        ctx.drawImage(strips[i], -5, -h*1.19, length*.81, h*2.38);
      }
      if (i >= 7 && i < 18) {
        ctx.rotate(.087);
        ctx.globalAlpha = power * .48;
        ctx.drawImage(strips[i], length*.073, -h*1.53, length*.67, h*3.06);
      }
      if (i > 6 && i < 15) {
        ctx.rotate(-.033);
        ctx.globalAlpha = power * .76;
        ctx.drawImage(strips[i], 2, -h*.52, length*.77, h*1.04);
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, 0, 0, 305);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.085 + .19 * upright, 'black');
    fade.addColorStop(.81, 'black');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 1050, 305);
    const ends = ctx.createLinearGradient(0, 0, 1050, 0);
    ends.addColorStop(0, 'transparent');
    ends.addColorStop(.12, 'black');
    ends.addColorStop(.89 - .13 * upright, 'black');
    ends.addColorStop(1, 'transparent');
    ctx.fillStyle = ends;
    ctx.fillRect(0, 0, 1050, 305);
    ctx.globalCompositeOperation = 'source-over';
  };
}
