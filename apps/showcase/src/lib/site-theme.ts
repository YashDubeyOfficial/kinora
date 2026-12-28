import { createKinora, createThemes, type ThemeValues } from '@kinora/ui/design';
import { fontSets } from './fonts';

/**
 * The website's own look: cool greys, near-black controls and Figtree. The grey
 * values follow Astryx, Meta's open source design system (MIT). Color is left
 * to the logo and to the components on show.
 */
const GREYS = {
  light: ['#ffffff', '#f7f9fa', '#f1f4f7', '#e7eaed', '#dee3e8', '#ccd3db', '#b5bec8', '#a4b0bc', '#748695', '#647685', '#445564', '#0a1317'],
  dark: ['#111112', '#1a1a1c', '#1f1f22', '#28292c', '#333539', '#494d53', '#5a5e66', '#6f747c', '#878d95', '#9ba1a8', '#b0b5bb', '#f2f4f6'],
} as const;

/** Controls take the ink color instead of a hue. */
function inked(scheme: 'light' | 'dark'): Partial<ThemeValues> {
  const greys = GREYS[scheme];
  const ink = greys[11];
  const focus = scheme === 'light' ? '#0064e0' : '#3e9efb';
  return {
    ...Object.fromEntries(greys.map((grey, i) => [`accent-${i + 1}`, grey])),
    'accent-9': ink,
    'accent-10': scheme === 'light' ? '#2b363c' : '#d3d7dc',
    'accent-11': ink,
    'on-accent': greys[0],
    'border-color-focus': focus,
    'outline-color': focus,
  };
}

const themes = createThemes({ accent: '#0a1317', neutral: GREYS });
for (const scheme of ['light', 'dark'] as const) {
  Object.assign(themes[scheme], inked(scheme));
  Object.assign(themes[`${scheme}_inverse`], inked(scheme === 'light' ? 'dark' : 'light'));
}

const { body, heading, mono } = fontSets.figtree;
export const siteConfig = createKinora({ themes, fonts: { body, heading, mono } });
