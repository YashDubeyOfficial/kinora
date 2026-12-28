import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { createKinora, createThemes, DEFAULT_ACCENT, KinoraProvider } from '@kinora/ui/design';
import { fontSets, type FontSet } from './fonts';
import { siteConfig } from './site-theme';

export const ACCENTS = [
  { name: 'Ember', hex: DEFAULT_ACCENT },
  { name: 'Marigold', hex: '#e79a00' },
  { name: 'Moss', hex: '#1c9348' },
  { name: 'Lagoon', hex: '#00a08a' },
  { name: 'Cobalt', hex: '#2573e6' },
  { name: 'Iris', hex: '#6a4ce2' },
  { name: 'Orchid', hex: '#d2468e' },
  { name: 'Graphite', hex: '#6b6b6b' },
] as const;

/** Color and type of one preview. */
export interface Look {
  accent: string;
  font: FontSet;
}

export interface Settings {
  scheme: 'light' | 'dark' | 'system';
  /** What the visitor chose for each item, by slug. The site itself never changes color. */
  looks: Record<string, Partial<Look>>;
  /** What the previews are drawn on. */
  device: 'phone' | 'fold' | 'tablet';
  turned: boolean;
  fold: 'folded' | 'half' | 'open';
}

const initial: Settings = { scheme: 'system', looks: {}, device: 'phone', turned: false, fold: 'open' };
const PLAIN: Look = { accent: DEFAULT_ACCENT, font: 'figtree' };
const KEY = 'kinora:settings';

function restore(): Settings {
  if (Platform.OS !== 'web') return initial;
  try {
    const { scheme, looks, device, turned, fold } = { ...initial, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) };
    return { scheme, looks, device, turned, fold };
  } catch {
    return initial;
  }
}

interface SettingsState extends Settings {
  resolved: 'light' | 'dark';
  set: (patch: Partial<Settings>) => void;
  setLook: (id: string, patch: Partial<Look>) => void;
  reset: () => void;
}
const SettingsContext = createContext<SettingsState | null>(null);

function configOf({ accent, font }: Look) {
  const { body, heading, mono } = fontSets[font];
  return createKinora({ themes: createThemes({ accent }), fonts: { body, heading, mono } });
}

/** Holds the visitor's choices and gives the site its own fixed theme. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(restore);
  const device = useColorScheme();
  const resolved = settings.scheme === 'system' ? (device === 'dark' ? 'dark' : 'light') : settings.scheme;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Private windows may refuse storage. The choices still work until reload.
    }
  }, [settings]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement;
    root.style.colorScheme = resolved;
    document.body.style.backgroundColor = siteConfig.themes[resolved].background ?? '';
  }, [resolved]);

  const set = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const setLook = useCallback((id: string, patch: Partial<Look>) => setSettings((s) => ({ ...s, looks: { ...s.looks, [id]: { ...s.looks[id], ...patch } } })), []);
  const reset = useCallback(() => setSettings(initial), []);
  const value = useMemo(() => ({ ...settings, resolved, set, setLook, reset }), [settings, resolved, set, setLook, reset]);
  return (
    <SettingsContext value={value}>
      <KinoraProvider config={siteConfig} defaultTheme={resolved}>
        {children}
      </KinoraProvider>
    </SettingsContext>
  );
}

export function useSettings(): SettingsState {
  const value = use(SettingsContext);
  if (!value) throw new Error('useSettings needs a SettingsProvider above it');
  return value;
}

/** The color and type chosen for one item, which no other item sees. */
export function useLook(id: string): Look & { changed: boolean; change: (patch: Partial<Look>) => void } {
  const { looks, setLook } = useSettings();
  const { accent = PLAIN.accent, font = PLAIN.font } = looks[id] ?? {};
  const known = font in fontSets ? font : PLAIN.font;
  return { accent, font: known, changed: accent !== PLAIN.accent, change: (patch) => setLook(id, patch) };
}

/** Draws its children in the look chosen for one item. */
export function Dressed({ id, children }: { id: string; children: ReactNode }) {
  const { resolved } = useSettings();
  const { accent, font } = useLook(id);
  const config = useMemo(() => configOf({ accent, font }), [accent, font]);
  return <KinoraProvider config={config} defaultTheme={resolved}>{children}</KinoraProvider>;
}
