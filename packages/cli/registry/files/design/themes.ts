import { alpha, createNeutral, createScale, readableOn, type Scale12, type Scheme } from './color';
import { createSequential, createSeries, STATUS } from './palette';

type Suffixed<K extends string> = K | `${K}-hover` | `${K}-press` | `${K}-focus`;
type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type ThemeKey =
  | Suffixed<'background'>
  | Suffixed<'color'>
  | Suffixed<'border-color'>
  | `color-${Step}`
  | `accent-${Step}`
  | `chart-${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`
  | `ramp-${1 | 2 | 3 | 4 | 5 | 6 | 7}`
  | 'background-strong'
  | 'background-transparent'
  | 'on-color'
  | 'on-accent'
  | 'muted'
  | 'shadow-color'
  | 'placeholder-color'
  | 'outline-color'
  | 'good'
  | 'warning'
  | 'serious'
  | 'critical';

export type ThemeValues = Record<ThemeKey, string>;
/** Sub-themes may define only some keys. The rest come from the parent. */
export type Themes = Record<string, Partial<ThemeValues>>;

function numbered<P extends string>(prefix: P, scale: readonly string[]) {
  return Object.fromEntries(scale.map((c, i) => [`${prefix}-${i + 1}`, c]));
}

function baseTheme(scheme: Scheme, n: Scale12, a: Scale12, accent: string): ThemeValues {
  return {
    background: n[0],
    'background-hover': n[1],
    'background-press': n[2],
    'background-focus': n[1],
    'background-strong': scheme === 'light' ? '#ffffff' : n[1],
    'background-transparent': alpha(n[0], 0),
    color: n[11],
    'color-hover': n[11],
    'color-press': n[10],
    'color-focus': n[11],
    muted: n[10],
    'border-color': n[4],
    'border-color-hover': n[5],
    'border-color-press': n[6],
    'border-color-focus': a[7],
    'on-color': n[0],
    'on-accent': readableOn(a[8]),
    'shadow-color': scheme === 'light' ? alpha(n[11], 0.14) : 'rgba(0, 0, 0, 0.55)',
    'placeholder-color': n[8],
    'outline-color': a[7],
    ...numbered('color', n),
    ...numbered('accent', a),
    ...numbered('chart', createSeries(accent, scheme)),
    ...numbered('ramp', createSequential(accent, scheme)),
    ...STATUS[scheme],
  } as ThemeValues;
}

/** A tinted theme: every `color-N` and surface key switches to one hue. */
function tintTheme(scheme: Scheme, hex: string): Partial<ThemeValues> {
  const s = createScale(hex, scheme);
  return {
    background: s[1],
    'background-hover': s[2],
    'background-press': s[3],
    'background-focus': s[2],
    'background-strong': s[0],
    color: s[11],
    'color-hover': s[11],
    'color-press': s[10],
    'color-focus': s[11],
    muted: s[10],
    'border-color': s[5],
    'border-color-hover': s[6],
    'border-color-press': s[7],
    'border-color-focus': s[8],
    'on-color': readableOn(s[8]),
    'outline-color': s[7],
    ...numbered('color', s),
  };
}

function solidTheme(hex: string, scheme: Scheme): Partial<ThemeValues> {
  const s = createScale(hex, scheme);
  const on = readableOn(s[8]);
  return {
    background: s[8],
    'background-hover': s[9],
    'background-press': s[7],
    'background-focus': s[9],
    color: on,
    'color-hover': on,
    'color-press': on,
    'color-focus': on,
    muted: alpha(on, 0.76),
    'border-color': 'transparent',
    'border-color-hover': 'transparent',
    'border-color-press': 'transparent',
  };
}

/** Raised surfaces. Nest `<Theme name="level2">` to step the background up. */
function levelTheme(n: Scale12, step: number): Partial<ThemeValues> {
  return {
    background: n[step],
    'background-hover': n[step + 1],
    'background-press': n[step + 2],
    'background-focus': n[step + 1],
    'border-color': n[step + 4],
    'border-color-hover': n[step + 5],
  };
}

export const namedColors = {
  blue: '#257de0',
  green: '#12903a',
  amber: '#e09a00',
  red: '#dc3c3d',
  violet: '#6a4ce2',
  pink: '#d94f8c',
} as const;

export interface CreateThemesOptions {
  /** Any hex. The whole system (neutrals, tints, charts) follows it. */
  accent: string;
  /** How much of the accent's hue the greys carry. 0 is pure grey. */
  neutralTint?: number;
  /** Your own twelve greys for each mode, from the page to the text, instead of the generated ones. */
  neutral?: Record<Scheme, Scale12>;
  /** Extra named color themes, for example `{ brand: '#0af' }`. */
  colors?: Record<string, string>;
}

/**
 * Builds every theme from one accent. Names follow `scheme_theme_subtheme`:
 * `dark`, `dark_accent`, `dark_accent_solid`, `light_level2`.
 */
export function createThemes({ accent, neutralTint, neutral: greys, colors }: CreateThemesOptions): Themes {
  const themes: Themes = {};
  const neutral = greys ?? {
    light: createNeutral(accent, 'light', neutralTint),
    dark: createNeutral(accent, 'dark', neutralTint),
  };
  for (const scheme of ['light', 'dark'] as const) {
    const n = neutral[scheme];
    const other = scheme === 'light' ? 'dark' : 'light';
    themes[scheme] = baseTheme(scheme, n, createScale(accent, scheme), accent);
    themes[`${scheme}_inverse`] = baseTheme(other, neutral[other], createScale(accent, other), accent);
    for (const step of [1, 2, 3]) themes[`${scheme}_level${step}`] = levelTheme(n, step);
    for (const [name, hex] of Object.entries({ accent, ...namedColors, ...colors })) {
      themes[`${scheme}_${name}`] = tintTheme(scheme, hex);
      themes[`${scheme}_${name}_solid`] = solidTheme(hex, scheme);
    }
  }
  return themes;
}
