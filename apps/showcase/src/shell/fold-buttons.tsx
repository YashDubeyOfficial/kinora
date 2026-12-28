import Svg, { Path } from 'react-native-svg';
import { useTheme, View, XStack } from '@kinora/ui/design';
import type { Settings } from '../lib/settings';

type Fold = Settings['fold'];

const SHAPES: { value: Fold; label: string; d: string }[] = [
  { value: 'folded', label: 'Close the device', d: 'M8.5 3.5h7A1.5 1.5 0 0 1 17 5v14a1.5 1.5 0 0 1-1.5 1.5h-7ZM8.5 3.5v17M6.5 4.5v15' },
  { value: 'half', label: 'Fold it halfway', d: 'M12 6.5v11M12 6.5 4.6 3.6A.8.8 0 0 0 3.500 4.300v15.400a.8.8 0 0 0 1.100.7L12 17.500l7.400 2.900a.8.8 0 0 0 1.100-.7V4.300a.8.8 0 0 0-1.100-.7Z' },
  { value: 'open', label: 'Open it flat', d: 'M3.500 4.500h17A1 1 0 0 1 21.500 5.500v13a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM12 4.500v15' },
];

/** Closed, half and open, drawn as the device looks in each. */
export function FoldButtons({ value, onChange }: { value: Fold; onChange: (value: Fold) => void }) {
  const theme = useTheme();
  return (
    <XStack gap="1" p="1" rounded="4" bg="color-3" accessibilityRole="radiogroup" accessibilityLabel="Fold">
      {SHAPES.map((s) => {
        const on = s.value === value;
        return (
          <View key={s.value} w={44} h={36} items="center" justify="center" rounded="3" bg={on ? 'background-strong' : 'transparent hover:color-4'} onPress={() => onChange(s.value)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={s.label}>
            <Svg width={23} height={23} viewBox="0 0 24 24"><Path d={s.d} fill="none" stroke={on ? theme['accent-11'] : theme.color} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" /></Svg>
          </View>
        );
      })}
    </XStack>
  );
}
