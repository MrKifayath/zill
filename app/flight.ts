import { clamp, ease } from './easing';
import type { View } from './ring';

const tau = 2 * Math.PI;
export const flightDuration = 0.395;
const train = 1 - flightDuration;
export const socket = 7;

// The last blade lands at twelve o'clock. Rotate the receiving wheel by
// exactly one slot between arrivals, then stop at the original hero pose.
export function launchTime(index: number, count: number) {
  const rank = (index - socket - 1 + count) % count;
  return train * rank / (count - 1);
}

export function winding(progress: number, count: number) {
  return tau * (count - 1) / count * (1 - progress) / train;
}

// Cubic Hermite spans share a tangent at each knot. Values are in camera
// space, so the dial stays circular even when the sculpture is tilted.
function span(t: number, from: number, to: number, a: number, b: number) {
  return from + (to - from) * ease(t) + t * (1 - t) * (a * (1 - t) - b * t);
}

export function flightPath(view: View, index: number, count: number, out: Float32Array) {
  const { open, origin, focal, distance } = view;
  if (!origin) return;
  const age = open - launchTime(index, count);
  const t = clamp(age / flightDuration);
  const scale = distance / focal;
  const w = origin.width * scale, h = origin.height * scale;
  const portrait = origin.width <= 720;
  const diameter = origin.diameter;
  const shift = ease(open / 0.245);
  const sourceX = origin.x * scale - w * (portrait ? 0.245 : 0.325) * shift;
  const sourceY = origin.y * scale + h * (portrait ? 0.17 : -0.081) * shift;
  const radius = diameter * 0.422;
  const phase = Math.PI / 2 - Math.min(0, age) * winding(0, count);
  const x0 = sourceX + radius * Math.cos(phase);
  const y0 = sourceY + radius * Math.sin(phase);
  const x1 = portrait ? sourceX + w * 0.25 : sourceX * 0.72;
  const x2 = portrait ? w * 0.235 : sourceX * 0.36;
  // Lift the tail clear of the lower arc as the ring closes.
  const lift = ease((open - 0.55) / 0.36);
  const y1 = sourceY + h * (portrait ? 0.109 : 0.252 + 0.042 * lift);
  const y2 = portrait ? sourceY - h * 0.076 : h * (-0.042 + 0.212 * lift);
  const dx = Math.max(0.1 * w, -sourceX * 0.34);
  const u = t * 3;
  let x, y;
  if (u < 1) {
    x = span(u, x0, x1, 1.32 * radius, portrait ? w * 0.32 : dx);
    y = span(u, y0, y1, 0, 0);
  } else if (u < 2) {
    x = span(u - 1, x1, x2, portrait ? w * 0.32 : dx, portrait ? 0 : dx);
    y = span(u - 1, y1, y2, 0, portrait ? -0.21 * h : 0);
  } else {
    x = span(u - 2, x2, -14, portrait ? 0 : dx, portrait ? -130 : 187);
    y = span(u - 2, y2, 199, portrait ? -0.21 * h : 0, 0);
  }
  const at = 4 * index;
  out[at] = x;
  out[at + 1] = y;
  out[at + 2] = t;
  out[at + 3] = phase + (portrait
    ? -1.55 * ease((t - 0.29) / 0.32) + 0.87 * ease((t - 0.7) / 0.3)
    : 0.89 * Math.sin(t * tau * 1.5) * Math.sin(Math.PI * t) - 0.24 * ease((t - 0.77) / 0.23));
}
