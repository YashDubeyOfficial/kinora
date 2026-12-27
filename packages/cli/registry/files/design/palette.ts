import { createScale, hexToOklch, oklchToHex, type Scheme } from './color';

/**
 * Eight chart hues in a fixed order. Neighbours stay apart for the common
 * forms of color blindness, so the order matters: take slots from the start and
 * never cycle. Each mode has its own steps.
 */
const SERIES: Record<Scheme, readonly string[]> = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};

export const STATUS = {
  light: { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d' },
  dark: { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d' },
} as const;

const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/**
 * The series palette for an accent. The order is rotated to open on the hue
 * nearest the accent, and that first slot takes the accent's own hue, held
 * inside the lightness band that stays legible on the surface.
 */
export function createSeries(accent: string, scheme: Scheme): string[] {
  const base = SERIES[scheme];
  const [l, c, h] = hexToOklch(accent);
  if (c < 0.04) return [...base];
  let start = 0;
  base.forEach((hex, i) => {
    if (hueGap(hexToOklch(hex)[2], h) < hueGap(hexToOklch(base[start])[2], h)) start = i;
  });
  const rotated = base.map((_, i) => base[(start + i) % base.length]);
  if (hueGap(hexToOklch(rotated[0])[2], h) < 14) {
    const [lo, hi] = scheme === 'light' ? [0.5, 0.74] : [0.52, 0.7];
    rotated[0] = oklchToHex([Math.min(hi, Math.max(lo, l)), Math.max(c, 0.11), h]);
  }
  return rotated;
}

/** One hue, light to dark, for magnitude (heatmaps, density). */
export function createSequential(accent: string, scheme: Scheme, steps = 7): string[] {
  const [, c, h] = hexToOklch(accent);
  const [from, to] = scheme === 'light' ? [0.93, 0.45] : [0.27, 0.78];
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return oklchToHex([from + (to - from) * t, c * (0.25 + 0.75 * Math.sin((0.15 + t * 0.6) * Math.PI)), h]);
  });
}

export { createScale };
