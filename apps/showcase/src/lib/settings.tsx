import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { createKinora, createThemes, DEFAULT_ACCENT, defaultTokens, KinoraProvider } from '@kinora/ui/design';
import { fontSets, type FontSet } from './fonts';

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

export interface Settings {
  accent: string;
  scheme: 'light' | 'dark' | 'system';
  font: FontSet;
  /** Multiplies the radius scale. 0 is square. */
  corners: number;
  /** What the previews are drawn on. */
  device: 'phone' | 'fold' | 'tablet';
  turned: boolean;
  fold: 'folded' | 'half' | 'open';
}

const initial: Settings = { accent: DEFAULT_ACCENT, scheme: 'system', font: 'grotesque', corners: 1, device: 'phone', turned: false, fold: 'open' };
const KEY = 'kinora:settings';

function restore(): Settings {
  if (Platform.OS !== 'web') return initial;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return { ...initial, ...saved, font: saved.font && saved.font in fontSets ? saved.font : initial.font };
  } catch {
    return initial;
  }
}

interface SettingsState extends Settings {
  resolved: 'light' | 'dark';
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}
const SettingsContext = createContext<SettingsState | null>(null);

/** Holds the live theme choices and feeds them to the design system. */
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

  const themes = useMemo(() => createThemes({ accent: settings.accent }), [settings.accent]);
  const config = useMemo(() => {
    const { body, heading, mono } = fontSets[settings.font];
    const radius = Object.fromEntries(Object.entries(defaultTokens.radius).map(([k, v]) => [k, k === 'full' ? v : v * settings.corners]));
    return createKinora({ themes, fonts: { body, heading, mono }, tokens: { ...defaultTokens, radius } });
  }, [themes, settings.font, settings.corners]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement;
    root.style.colorScheme = resolved;
    document.body.style.backgroundColor = themes[resolved].background ?? '';
  }, [resolved, themes]);

  const set = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const reset = useCallback(() => setSettings(initial), []);
  const value = useMemo(() => ({ ...settings, resolved, set, reset }), [settings, resolved, set, reset]);
  return (
    <SettingsContext value={value}>
      <KinoraProvider config={config} defaultTheme={resolved}>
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
