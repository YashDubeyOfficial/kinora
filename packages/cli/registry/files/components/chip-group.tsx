/**
 * @title Chip Group
 * @category Inputs
 * @description Filters you can switch on together. A tick slides in and the row makes room for it.
 * @tags layout, spring
 * @keep the neighbours moving over instead of jumping
 */
import { Pressable, View as RNView } from 'react-native';
import Animated, { FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { Text, useConfig, useTheme } from '../design';
import { Icon } from './icon';

export interface ChipGroupProps<T extends string = string> {
  options: readonly T[];
  /** The chosen options. */
  value: T[];
  onValueChange?: (value: T[]) => void;
  /** Allows only one at a time. @default false */
  single?: boolean;
}

const slide = LinearTransition.springify().damping(19).stiffness(220);

export function ChipGroup<T extends string>({ options, value, onValueChange, single = false }: ChipGroupProps<T>) {
  const theme = useTheme();
  const { tokens } = useConfig();
  return (
    <RNView style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <Animated.View key={o} layout={slide}>
            <Pressable
              onPress={() => onValueChange?.(on ? value.filter((v) => v !== o) : single ? [o] : [...value, o])}
              accessibilityRole={single ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: on }}
              style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: Math.min(18, tokens.radius['8']), borderWidth: 1.5, borderColor: on ? theme['accent-9'] : theme['border-color-hover'], backgroundColor: on ? theme['accent-3'] : 'transparent' }}
            >
              {on ? (
                <Animated.View entering={ZoomIn.springify().damping(13).stiffness(260)} exiting={FadeOut.duration(80)}>
                  <Icon name="check" size={14} color="accent-11" strokeWidth={2.4} />
                </Animated.View>
              ) : null}
              <Text fontSize="3" fontWeight="500" color={on ? 'accent-11' : 'color'}>{o}</Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </RNView>
  );
}
