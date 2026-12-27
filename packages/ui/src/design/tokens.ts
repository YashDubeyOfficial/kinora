/** Raw values. Themes and components refer to them by key, for example `p="4"`. */

export interface Tokens {
  size: Record<string, number>;
  space: Record<string, number>;
  radius: Record<string, number>;
  zIndex: Record<string, number>;
  color: Record<string, string>;
}

export function createTokens<T extends Partial<Tokens>>(tokens: T): T {
  return tokens;
}

const size = {
  '0': 0, '0.5': 4, '1': 20, '2': 28, '3': 36, '4': 44, '5': 52, '6': 64,
  '7': 74, '8': 84, '9': 94, '10': 104, '12': 144, '14': 184, '16': 224,
} as const;

const space = {
  '0': 0, '0.25': 1, '0.5': 2, '0.75': 3, '1': 4, '1.5': 6, '2': 8, '2.5': 10, '3': 12, '3.5': 14,
  '4': 16, '5': 20, '6': 24, '7': 32, '8': 40, '9': 48, '10': 64, '12': 96,
  '-1': -4, '-2': -8, '-3': -12, '-4': -16, '-5': -20, '-6': -24,
} as const;

const radius = {
  '0': 0, '1': 4, '2': 6, '3': 8, '4': 12, '5': 16, '6': 20, '7': 28, '8': 36, full: 999,
} as const;

const zIndex = { '0': 0, '1': 100, '2': 200, '3': 300, '4': 400, '5': 500 } as const;

const color = { white: '#ffffff', black: '#0b0b0a', transparent: 'transparent' } as const;

export const defaultTokens = createTokens({ size, space, radius, zIndex, color });

export type SizeToken = keyof typeof size;
export type SpaceToken = keyof typeof space;
export type RadiusToken = keyof typeof radius;
