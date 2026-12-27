import { defaultAnimations, type MotionToken } from './animations';
import { defaultFonts, type FontDefinition } from './fonts';
import { createThemes, type Themes } from './themes';
import { defaultTokens, type Tokens } from './tokens';

export interface MediaQuery {
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
}

export interface KinoraConfig {
  tokens: Tokens;
  themes: Themes;
  fonts: Record<string, FontDefinition>;
  media: Record<string, MediaQuery>;
  shorthands: Record<string, string>;
  animations: Record<string, MotionToken>;
}

export const defaultMedia = {
  sm: { maxWidth: 640 },
  md: { maxWidth: 900 },
  lg: { maxWidth: 1180 },
  gtSm: { minWidth: 641 },
  gtMd: { minWidth: 901 },
  gtLg: { minWidth: 1181 },
  short: { maxHeight: 700 },
} satisfies Record<string, MediaQuery>;

export const defaultShorthands = {
  p: 'padding', px: 'paddingHorizontal', py: 'paddingVertical',
  pt: 'paddingTop', pb: 'paddingBottom', pl: 'paddingLeft', pr: 'paddingRight',
  m: 'margin', mx: 'marginHorizontal', my: 'marginVertical',
  mt: 'marginTop', mb: 'marginBottom', ml: 'marginLeft', mr: 'marginRight',
  w: 'width', h: 'height', minW: 'minWidth', maxW: 'maxWidth', minH: 'minHeight', maxH: 'maxHeight',
  bg: 'backgroundColor', rounded: 'borderRadius', items: 'alignItems', justify: 'justifyContent',
  self: 'alignSelf', grow: 'flexGrow', shrink: 'flexShrink', z: 'zIndex',
  t: 'top', b: 'bottom', l: 'left', r: 'right', text: 'textAlign',
} as const;

/**
 * Builds a config. Every key is optional and falls back to the default preset,
 * so `createKinora({ themes: createThemes({ accent: '#0a7' }) })` is enough to
 * rebrand an app.
 */
export function createKinora(config: Partial<KinoraConfig> = {}): KinoraConfig {
  return {
    tokens: { ...defaultTokens, ...config.tokens },
    themes: config.themes ?? createThemes({ accent: DEFAULT_ACCENT }),
    fonts: { ...defaultFonts, ...config.fonts },
    media: { ...defaultMedia, ...config.media },
    shorthands: { ...defaultShorthands, ...config.shorthands },
    animations: { ...defaultAnimations, ...config.animations },
  };
}

export const DEFAULT_ACCENT = '#f0532d';
export const defaultConfig = createKinora();
