import { Platform } from 'react-native';

type Weight = '400' | '500' | '600' | '700';

export interface FontDefinition {
  /** The family used when no face matches. */
  family: string;
  size: Record<string, number>;
  lineHeight: Record<string, number>;
  letterSpacing: Record<string, number>;
  /**
   * One loaded font file per weight. Android picks files by family name and not
   * by weight, so name each file here.
   */
  face?: Partial<Record<Weight, { normal: string; italic?: string }>>;
}

const size = { '1': 11, '2': 12, '3': 13, '4': 15, '5': 17, '6': 20, '7': 24, '8': 30, '9': 38, '10': 50, '11': 64 };

/** Fills in the scales you leave out. Small text gets loose leading, large text tight. */
export function createFont(font: Partial<FontDefinition> & { family: string; tracking?: number }): FontDefinition {
  const sizes = { ...size, ...font.size };
  const leading = (px: number) => Math.round(px * (px <= 13 ? 1.42 : px <= 17 ? 1.46 : px <= 24 ? 1.28 : px <= 38 ? 1.14 : 1.04));
  const tracking = font.tracking ?? 0;
  return {
    family: font.family,
    face: font.face,
    size: sizes,
    lineHeight: { ...Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, leading(v)])), ...font.lineHeight },
    letterSpacing: {
      ...Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, v >= 20 ? +(v * tracking).toFixed(2) : 0])),
      ...font.letterSpacing,
    },
  };
}

const system = Platform.select({
  web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  ios: 'System',
  default: 'sans-serif',
});
const mono = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, monospace', ios: 'Menlo', default: 'monospace' });

export const defaultFonts = {
  body: createFont({ family: system }),
  heading: createFont({ family: system, tracking: -0.02 }),
  mono: createFont({ family: mono }),
};

export function resolveFace(font: FontDefinition, weight: string | number = '400', italic = false) {
  const key = String(weight === 'bold' ? 700 : weight === 'normal' ? 400 : weight) as Weight;
  const face = font.face?.[key] ?? font.face?.['400'];
  if (face) return { fontFamily: (italic && face.italic) || face.normal };
  return { fontFamily: font.family, fontWeight: key as Weight, ...(italic ? { fontStyle: 'italic' as const } : null) };
}
