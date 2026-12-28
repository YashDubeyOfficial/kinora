import { createContext, use, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { Scheme } from './color';
import { defaultConfig, type KinoraConfig, type MediaQuery } from './config';
import { useScreen } from './fold';
import { createThemes, type Themes, type ThemeKey, type ThemeValues } from './themes';

interface ThemeState {
  /** Full resolved name, for example `dark_accent_solid`. */
  name: string;
  scheme: Scheme;
  values: ThemeValues;
}

const ConfigContext = createContext<KinoraConfig>(defaultConfig);
const ThemeContext = createContext<ThemeState | null>(null);

function chain(themes: Themes, name: string): ThemeValues {
  const parts = name.split('_');
  const merged: Partial<ThemeValues> = {};
  for (let i = 1; i <= parts.length; i++) Object.assign(merged, themes[parts.slice(0, i).join('_')]);
  return merged as ThemeValues;
}

/**
 * Finds the theme a name means here. Inside `dark_accent`, `solid` tries
 * `dark_accent_solid`, then `dark_solid`, then a theme called `solid`.
 */
function resolveName(themes: Themes, parent: string, name: string): string {
  const parts = parent.split('_');
  for (let i = parts.length; i > 0; i--) {
    const candidate = `${parts.slice(0, i).join('_')}_${name}`;
    if (themes[candidate]) return candidate;
  }
  return themes[name] ? name : parent;
}

const schemeOf = (name: string): Scheme => {
  const dark = name.startsWith('dark');
  return name.includes('_inverse') ? (dark ? 'light' : 'dark') : dark ? 'dark' : 'light';
};

const rootCache = new WeakMap<Themes, Map<string, ThemeState>>();
function stateFor(themes: Themes, name: string): ThemeState {
  let byName = rootCache.get(themes);
  if (!byName) rootCache.set(themes, (byName = new Map()));
  let state = byName.get(name);
  if (!state) byName.set(name, (state = { name, scheme: schemeOf(name), values: chain(themes, name) }));
  return state;
}

export interface KinoraProviderProps {
  config?: KinoraConfig;
  /** `system` follows the device. */
  defaultTheme?: Scheme | 'system' | (string & {});
  children: ReactNode;
}

/** Puts a config and a root theme in reach of every component below it. */
export function KinoraProvider({ config = defaultConfig, defaultTheme = 'system', children }: KinoraProviderProps) {
  const device = useColorScheme();
  const name = defaultTheme === 'system' ? (device === 'dark' ? 'dark' : 'light') : defaultTheme;
  return (
    <ConfigContext value={config}>
      <ThemeContext value={stateFor(config.themes, name)}>{children}</ThemeContext>
    </ConfigContext>
  );
}

function useThemeState(name?: string): ThemeState {
  const config = use(ConfigContext);
  const device = useColorScheme();
  const parent = use(ThemeContext) ?? stateFor(config.themes, device === 'dark' ? 'dark' : 'light');
  return name ? stateFor(config.themes, resolveName(config.themes, parent.name, name)) : parent;
}

/** Switches the theme for its subtree. Names nest: `accent`, then `solid`. */
export function Theme({ name, children }: { name?: string; children: ReactNode }) {
  return <ThemeContext value={useThemeState(name)}>{children}</ThemeContext>;
}

/** Gives its subtree an accent of its own. Everything outside keeps the color it had. */
export function Accent({ color, children }: { color: string; children: ReactNode }) {
  const config = use(ConfigContext);
  const scheme = useThemeState().scheme;
  const own = useMemo(() => ({ ...config, themes: createThemes({ accent: color }) }), [color, config]);
  return <KinoraProvider config={own} defaultTheme={scheme}>{children}</KinoraProvider>;
}

/** Overrides single theme values for its subtree. The rest are inherited. */
export function ThemeUpdate({ values, children }: { values: Partial<ThemeValues>; children: ReactNode }) {
  const parent = useThemeState();
  const state = useMemo(() => ({ ...parent, values: { ...parent.values, ...values } }), [parent, values]);
  return <ThemeContext value={state}>{children}</ThemeContext>;
}

/** The current theme's values as plain strings, ready for Skia or a style. */
export function useTheme(name?: string): ThemeValues {
  return useThemeState(name).values;
}

export function useThemeName(): string {
  return useThemeState().name;
}

export function useScheme(): Scheme {
  return useThemeState().scheme;
}

export function useConfig(): KinoraConfig {
  return use(ConfigContext);
}

/** The eight series colors of the current theme, in their fixed order. */
export function useSeriesColors(): string[] {
  const { values } = useThemeState();
  return useMemo(() => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => values[`chart-${i}` as ThemeKey]), [values]);
}

const matches = (q: MediaQuery, w: number, h: number) =>
  (q.minWidth === undefined || w >= q.minWidth) &&
  (q.maxWidth === undefined || w <= q.maxWidth) &&
  (q.minHeight === undefined || h >= q.minHeight) &&
  (q.maxHeight === undefined || h <= q.maxHeight);

/** Which media queries match now, for example `useMedia().gtMd`. */
export function useMedia(): Record<string, boolean> {
  const { media } = use(ConfigContext);
  const { width, height } = useScreen();
  const flags = Object.entries(media).map(([k, q]) => `${k}:${matches(q, width, height) ? 1 : 0}`).join(',');
  return useMemo(
    () => Object.fromEntries(flags.split(',').map((f) => [f.slice(0, -2), f.endsWith('1')])),
    [flags],
  );
}
