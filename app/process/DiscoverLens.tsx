'use client';

import { useEffect, useRef } from 'react';
import { motionPreference } from '../motionPreference';

// Refract a small patch of the live heading. Sample the type once per font
// or size change, then remap only the pixels under the lens on pointer moves.
export default function DiscoverLens() {
  const word = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const label = word.current!,
      glass = lens.current!,
      surface = canvas.current!;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const motion = motionPreference();
    let paint = 0,
      alive = true,
      inside = false;
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    const size = 212;
    const source = document.createElement('canvas');
    const type = source.getContext('2d', { willReadFrequently: true });
    if (!type) return;
    const diameter = size * 2;
    source.width = source.height = diameter;
    surface.width = surface.height = size;
    const result = ctx.createImageData(size, size);
    let pixels: Uint8ClampedArray;
    function draw() {
      paint = 0;
      if (!inside || !pixels) return;
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      glass.style.translate = x * 100 - 50 + '% ' + (y * 100 - 50) + '%';
      let i = 0;
      for (let row = 0; row < size; row++)
        for (let col = 0; col < size; col++) {
          const u = col - size * 0.5,
            v = row - size * 0.5;
          const r2 = ((u * u + v * v) * 4) / (size * size);
          const bevel = Math.min(
            1,
            Math.max(
              0,
              (Math.max(Math.abs(u - 0.14 * v), Math.abs(v + 0.14 * u)) / size - 0.386) / 0.065,
            ),
          );
          const scale = 0.925 - 0.022 * r2 + bevel * 0.14;
          const dispersion = 0.002 + 0.011 * bevel;
          for (let channel = 0; channel < 3; channel++) {
            const ratio = scale + dispersion * (channel - 1);
            const px = Math.round(size * (1 + x) + u * ratio),
              py = Math.round(size * (1 + y) + v * ratio);
            result.data[i++] = pixels[(py * diameter + px) * 4 + channel];
          }
          result.data[i++] = 255;
        }
      ctx!.putImageData(result, 0, 0);
      glass.hidden = false;
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) paint = requestAnimationFrame(draw);
    }
    function measure() {
      if (!alive || !inside) return;
      const style = getComputedStyle(label);
      const fontSize = parseFloat(style.fontSize);
      const width = fontSize * 0.88;
      const range = document.createRange();
      range.setStart(label.firstChild!, 4);
      range.setEnd(label.firstChild!, 5);
      const o = range.getBoundingClientRect(),
        rect = label.getBoundingClientRect();
      const cx = o.left - rect.left + o.width / 2 - parseFloat(style.letterSpacing) / 2;
      const cy = rect.height * 0.56;
      glass.style.left = cx + 'px';
      glass.style.top = cy + 'px';
      type!.setTransform(size / width, 0, 0, size / width, 0, 0);
      type!.font = style.fontWeight + ' ' + fontSize + 'px ' + style.fontFamily;
      type!.letterSpacing = style.letterSpacing;
      const metrics = type!.measureText('Discover.');
      const baseline =
        (rect.height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
      type!.fillStyle = '#c9e6f9';
      type!.fillRect(0, 0, width * 2, width * 2);
      type!.fillStyle = style.color;
      type!.fillText('Discover.', width - cx, width + baseline - cy);
      pixels = type!.getImageData(0, 0, diameter, diameter).data;
      cancelAnimationFrame(paint);
      draw();
    }
    function follow(event?: PointerEvent) {
      if (!inside || motion.matches) return;
      const rect = label.getBoundingClientRect();
      tx = event
        ? Math.max(
            -0.082,
            Math.min(0.082, ((event.clientX - rect.x - rect.width * 0.56) / rect.width) * 0.23),
          )
        : 0;
      ty = event
        ? Math.max(
            -0.055,
            Math.min(0.055, ((event.clientY - rect.y - rect.height * 0.56) / rect.height) * 0.09),
          )
        : 0;
      if (!paint) paint = requestAnimationFrame(draw);
    }
    const scene = label.closest('article')!;
    const leave = () => follow();
    const view = new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting;
      if (inside) measure();
    });
    view.observe(label);
    const observer = new ResizeObserver(measure);
    observer.observe(label);
    document.fonts.ready.then(measure);
    scene.addEventListener('pointermove', follow);
    scene.addEventListener('pointerleave', leave);
    return () => {
      alive = false;
      cancelAnimationFrame(paint);
      view.disconnect();
      observer.disconnect();
      scene.removeEventListener('pointermove', follow);
      scene.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <span className="lens-word" ref={word}>
      Discover.
      <span aria-hidden="true" className="build-lens" ref={lens} hidden>
        <canvas ref={canvas} />
      </span>
    </span>
  );
}
