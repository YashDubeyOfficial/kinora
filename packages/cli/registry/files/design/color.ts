/**
 * Color maths for the design system. Everything works in OKLCH, so a scale
 * generated from any hex keeps an even perceived lightness.
 */

export type RGB = readonly [r: number, g: number, b: number];
export type OKLCH = readonly [l: number, c: number, h: number];

export function parseHex(hex: string): RGB {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = Number.parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function isHex(value: string): boolean {
  return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

export function toHex([r, g, b]: RGB): string {
  const part = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

const toLinear = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => {
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return s * 255;
};

export function hexToOklch(hex: string): OKLCH {
  const [r, g, b] = parseHex(hex).map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = (Math.atan2(B, A) * 180) / Math.PI;
  return [L, Math.hypot(A, B), (hue + 360) % 360];
}

function oklchToLinear([L, C, H]: OKLCH): [number, number, number] {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Converts to hex, lowering chroma until the color fits in sRGB. */
export function oklchToHex([L, C, H]: OKLCH): string {
  let chroma = C;
  for (let i = 0; i < 24; i++) {
    const rgb = oklchToLinear([L, chroma, H]);
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return toHex(rgb.map(fromLinear) as unknown as RGB);
    }
    chroma *= 0.92;
  }
  return toHex(oklchToLinear([L, 0, H]).map(fromLinear) as unknown as RGB);
}

/** `hex` at `opacity` (0 to 1), as an rgba() string. */
export function alpha(hex: string, opacity: number): string {
  if (!hex.startsWith('#')) return hex;
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** Mixes `a` towards `b`. `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const x = parseHex(a);
  const y = parseHex(b);
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * amount) as unknown as RGB);
}

export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map(toLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** White or near-black, whichever reads better on `hex`. White wins ties down to 3:1. */
export function readableOn(hex: string): string {
  return contrast(hex, '#ffffff') >= 3 ? '#ffffff' : '#12110f';
}

export type Scheme = 'light' | 'dark';
export type Scale12 = readonly string[];

const LIGHTNESS: Record<Scheme, readonly number[]> = {
  light: [0.992, 0.976, 0.95, 0.922, 0.89, 0.845, 0.78, 0.69, -1, -1, 0.5, 0.27],
  dark: [0.168, 0.2, 0.238, 0.276, 0.316, 0.368, 0.44, 0.54, -1, -1, 0.79, 0.95],
};
const CHROMA: Record<Scheme, readonly number[]> = {
  light: [0.03, 0.08, 0.18, 0.3, 0.42, 0.55, 0.7, 0.88, 1, 1, 0.95, 0.5],
  dark: [0.14, 0.2, 0.32, 0.42, 0.5, 0.58, 0.7, 0.86, 1, 1, 0.8, 0.28],
};

/**
 * Twelve steps from one color. Steps 1-2 are app backgrounds, 3-5 component
 * fills, 6-8 borders, 9-10 the solid color itself, 11-12 text.
 */
export function createScale(hex: string, scheme: Scheme): Scale12 {
  const [L, C, H] = hexToOklch(hex);
  return LIGHTNESS[scheme].map((step, i) => {
    if (i === 8) return hex.startsWith('#') ? hex : `#${hex}`;
    if (i === 9) return oklchToHex([scheme === 'light' ? L - 0.045 : L + 0.045, C, H]);
    return oklchToHex([step, C * CHROMA[scheme][i], H]);
  });
}

const NEUTRAL: Record<Scheme, readonly number[]> = {
  light: [0.988, 0.968, 0.945, 0.92, 0.895, 0.86, 0.8, 0.7, 0.62, 0.57, 0.47, 0.205],
  dark: [0.165, 0.198, 0.23, 0.262, 0.295, 0.335, 0.4, 0.5, 0.58, 0.63, 0.755, 0.955],
};

/** Greys that carry a trace of the accent's hue, so surfaces sit with it. */
export function createNeutral(accent: string, scheme: Scheme, tint = 0.0035): Scale12 {
  const [, c, h] = hexToOklch(accent);
  const chroma = c < 0.02 ? 0 : tint;
  return NEUTRAL[scheme].map((l) => oklchToHex([l, chroma, h]));
}
