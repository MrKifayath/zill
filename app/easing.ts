export const clamp = (n: number) => Math.max(0, Math.min(n, 1));

export function ease(n: number) {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
}
