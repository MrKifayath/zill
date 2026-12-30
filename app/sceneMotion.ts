import { motionPreference } from './motionPreference';

export function motionEnabled() {
  // Route changes and the landing page share the studio playback control.
  // A second media-query check here used to disable only the camera moves.
  return !motionPreference().matches;
}

export const glide = 'cubic-bezier(.65,0,.16,1)';

// Transform the destination from the exact screen rectangle of the departing
// artwork. Translate and scale leave the layout's centering transform intact.
export function movePlane(plane: HTMLElement, from: DOMRect, duration: number) {
  for (const animation of plane.getAnimations()) animation.cancel();
  const to = plane.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const dx = from.left - to.left + (from.width - to.width) / 2;
  const dy = from.top - to.top + (from.height - to.height) / 2;
  const scale = from.width / to.width;
  const lift = Math.min(42, Math.abs(dx) * .1);
  const base = getComputedStyle(plane).transform;
  const frame = (x:number, y:number, zoom:number, angle:number) => ({
    transform: `translate(${x}px,${y}px) ${base === 'none' ? '' : base} rotate(${angle}deg) scale(${zoom})`,
  });
  plane.animate([
    frame(dx,dy,scale,0),
    {...frame(dx*.47,dy*.47-lift,.49*scale+.54, dx>0 ? -2.3 : 2.3), offset:.53},
    frame(0,0,1,0),
  ], { duration, easing:glide });
}
