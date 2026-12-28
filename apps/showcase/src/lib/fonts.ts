import { createFont, defaultFonts, type FontDefinition } from '@kinora/ui/design';

export const fontFiles = {
  Figtree_400Regular: require('@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf'),
  Figtree_500Medium: require('@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf'),
  Figtree_600SemiBold: require('@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf'),
  Figtree_700Bold: require('@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf'),
  HankenGrotesk_400Regular: require('@expo-google-fonts/hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf'),
  HankenGrotesk_500Medium: require('@expo-google-fonts/hanken-grotesk/500Medium/HankenGrotesk_500Medium.ttf'),
  HankenGrotesk_600SemiBold: require('@expo-google-fonts/hanken-grotesk/600SemiBold/HankenGrotesk_600SemiBold.ttf'),
  HankenGrotesk_700Bold: require('@expo-google-fonts/hanken-grotesk/700Bold/HankenGrotesk_700Bold.ttf'),
  BricolageGrotesque_600SemiBold: require('@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf'),
  BricolageGrotesque_700Bold: require('@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf'),
  SpaceGrotesk_400Regular: require('@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf'),
  SpaceGrotesk_500Medium: require('@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf'),
  SpaceGrotesk_600SemiBold: require('@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf'),
  SpaceGrotesk_700Bold: require('@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf'),
  InstrumentSerif_400Regular: require('@expo-google-fonts/instrument-serif/400Regular/InstrumentSerif_400Regular.ttf'),
  JetBrainsMono_400Regular: require('@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf'),
  JetBrainsMono_600SemiBold: require('@expo-google-fonts/jetbrains-mono/600SemiBold/JetBrainsMono_600SemiBold.ttf'),
};

const hanken = {
  '400': { normal: 'HankenGrotesk_400Regular' },
  '500': { normal: 'HankenGrotesk_500Medium' },
  '600': { normal: 'HankenGrotesk_600SemiBold' },
  '700': { normal: 'HankenGrotesk_700Bold' },
};
const figtree = {
  '400': { normal: 'Figtree_400Regular' },
  '500': { normal: 'Figtree_500Medium' },
  '600': { normal: 'Figtree_600SemiBold' },
  '700': { normal: 'Figtree_700Bold' },
};
const space = {
  '400': { normal: 'SpaceGrotesk_400Regular' },
  '500': { normal: 'SpaceGrotesk_500Medium' },
  '600': { normal: 'SpaceGrotesk_600SemiBold' },
  '700': { normal: 'SpaceGrotesk_700Bold' },
};
const bricolage = { '400': { normal: 'BricolageGrotesque_600SemiBold' }, '600': { normal: 'BricolageGrotesque_600SemiBold' }, '700': { normal: 'BricolageGrotesque_700Bold' } };
const jetbrains = { '400': { normal: 'JetBrainsMono_400Regular' }, '500': { normal: 'JetBrainsMono_400Regular' }, '600': { normal: 'JetBrainsMono_600SemiBold' }, '700': { normal: 'JetBrainsMono_600SemiBold' } };

const mono = createFont({ family: 'JetBrainsMono_400Regular', face: jetbrains });
const hankenBody = createFont({ family: 'HankenGrotesk_400Regular', face: hanken });

const figtreeBody = createFont({ family: 'Figtree_400Regular', face: figtree });

export const fontSets = {
  figtree: { label: 'Figtree', body: figtreeBody, heading: createFont({ family: 'Figtree_600SemiBold', face: { ...figtree, '700': figtree['600'] }, tracking: -0.03 }), mono },
  grotesque: { label: 'Bricolage', body: hankenBody, heading: createFont({ family: 'BricolageGrotesque_700Bold', face: bricolage, tracking: -0.025 }), mono },
  space: { label: 'Space', body: createFont({ family: 'SpaceGrotesk_400Regular', face: space }), heading: createFont({ family: 'SpaceGrotesk_700Bold', face: space, tracking: -0.03 }), mono },
  serif: { label: 'Serif', body: hankenBody, heading: createFont({ family: 'InstrumentSerif_400Regular', face: { '400': { normal: 'InstrumentSerif_400Regular' } }, tracking: -0.01 }), mono },
  mono: { label: 'Mono', body: mono, heading: createFont({ family: 'JetBrainsMono_600SemiBold', face: jetbrains, tracking: -0.03 }), mono },
  system: { label: 'System', ...defaultFonts },
} satisfies Record<string, { label: string; body: FontDefinition; heading: FontDefinition; mono: FontDefinition }>;

export type FontSet = keyof typeof fontSets;
