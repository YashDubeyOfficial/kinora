import Svg, { Path } from 'react-native-svg';
import { useTheme, View, XStack } from '@kinora/ui/design';
import type { Settings } from '../lib/settings';

type Fold = Settings['fold'];

const SHAPES: { value: Fold; label: string; d: string; detail: string }[] = [
  { value: 'folded', label: 'Close the device', d: 'M7 5.2c0-.9.7-1.7 1.6-1.700h5.900A2.5 2.5 0 0 1 17 6v12a2.5 2.5 0 0 1-2.5 2.500H8.600c-.9 0-1.6-.8-1.6-1.700Z', detail: 'M14.2 6.700h.01' },
  { value: 'half', label: 'Fold it halfway', d: 'M4.8 5.1 12 6.700l7.2-1.600a1.5 1.5 0 0 1 1.8 1.500v10.800a1.5 1.5 0 0 1-1.8 1.500L12 17.300l-7.2 1.600A1.5 1.5 0 0 1 3 17.400V6.600a1.5 1.5 0 0 1 1.8-1.500Z', detail: 'M12 6.700v10.6' },
  { value: 'open', label: 'Open it flat', d: 'M5 5h14a2.5 2.5 0 0 1 2.5 2.500v9A2.5 2.5 0 0 1 19 19H5a2.5 2.5 0 0 1-2.5-2.500v-9A2.5 2.5 0 0 1 5 5Z', detail: 'M9.5 16.300h5' },
];

/** Closed, half and open, drawn as the device looks in each. */
export function FoldButtons({ value, onChange }: { value: Fold; onChange: (value: Fold) => void }) {
  const theme = useTheme();
  const tint = theme['accent-9'] ?? theme.color;
  return (
    <XStack gap="1" accessibilityRole="radiogroup" accessibilityLabel="Fold">
      {SHAPES.map((s) => {
        const on = s.value === value;
        return (
          <View key={s.value} w={44} h={36} items="center" justify="center" rounded="full" bg={on ? 'color-4' : 'transparent hover:color-3'} onPress={() => onChange(s.value)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={s.label}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d={s.d} fill={on ? tint : theme['color-5']} fillOpacity={on ? 0.24 : 1} stroke={on ? tint : theme.color} strokeWidth={1.6} strokeLinejoin="round" />
              <Path d={s.detail} stroke={on ? tint : theme.color} strokeWidth={1.6} strokeLinecap="round" />
            </Svg>
          </View>
        );
      })}
    </XStack>
  );
}

/** A device with two arrows around it. */
export function TurnGlyph({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 7.500h6a1.5 1.5 0 0 1 1.5 1.500v6a1.5 1.5 0 0 1-1.5 1.500H9A1.5 1.5 0 0 1 7.5 15V9A1.5 1.5 0 0 1 9 7.500Z" />
      <Path d="M3.5 9.500V7a3.5 3.5 0 0 1 3.5-3.500h2.500M7.7 1.600l2 1.9-2 1.900M20.5 14.500V17a3.5 3.5 0 0 1-3.5 3.500h-2.500M16.3 22.400l-2-1.9 2-1.9" />
    </Svg>
  );
}
