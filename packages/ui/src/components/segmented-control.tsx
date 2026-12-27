/**
 * @title Segmented Control
 * @category Inputs
 * @description One choice out of a few. The pill slides to your choice, stretching while it travels.
 * @tags spring, layout
 * @keep the leading edge moving faster than the trailing edge
 */
import { useEffect, useState } from 'react';
import { Pressable, View as RNView } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, Text, useTheme } from '../design';
import { Icon, type IconName } from './icon';

export interface SegmentedControlProps<T extends string = string> {
  /** Values, or values with a label and an icon. */
  options: readonly (T | { value: T; label: string; icon?: IconName })[];
  value: T;
  onValueChange?: (value: T) => void;
  /** @default 'md' */
  size?: 'sm' | 'md';
  /** Segments share the full width. @default false */
  full?: boolean;
}

export function SegmentedControl<T extends string>({ options, value, onValueChange, size = 'md', full = false }: SegmentedControlProps<T>) {
  const theme = useTheme();
  const items = options.map((o) => (typeof o === 'string' ? { value: o, label: o, icon: undefined } : o));
  const [boxes, setBoxes] = useState<Record<string, { x: number; width: number }>>({});
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const shown = useSharedValue(0);
  const box = boxes[value];
  const height = size === 'sm' ? 28 : 36;

  useEffect(() => {
    if (!box) return;
    const end = box.x + box.width;
    if (shown.value === 0) {
      left.value = box.x;
      right.value = end;
      shown.value = 1;
      return;
    }
    const forward = box.x > left.value;
    left.value = withSpring(box.x, spring(forward ? 'medium' : 'quicker'));
    right.value = withSpring(end, spring(forward ? 'quicker' : 'medium'));
  }, [box?.x, box?.width]);

  const pill = useAnimatedStyle(() => ({ opacity: shown.value, width: Math.max(0, right.value - left.value), transform: [{ translateX: left.value }] }));
  return (
    <RNView style={{ alignItems: full ? 'stretch' : 'flex-start' }}>
    <RNView accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 3, borderRadius: height / 3 + 3, backgroundColor: theme['color-3'] }}>
      <Animated.View style={[{ position: 'absolute', top: 3, left: 0, height, borderRadius: height / 3, backgroundColor: theme['background-strong'], boxShadow: `0 1px 4px ${theme['shadow-color']}` }, pill]} />
      {items.map((item) => {
        const on = item.value === value;
        return (
          <Pressable
            key={item.value}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              setBoxes((b) => (b[item.value]?.x === x && b[item.value]?.width === width ? b : { ...b, [item.value]: { x, width } }));
            }}
            onPress={() => onValueChange?.(item.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ height, flexGrow: full ? 1 : 0, flexDirection: 'row', gap: 6, paddingHorizontal: size === 'sm' ? 10 : 14, alignItems: 'center', justifyContent: 'center' }}
          >
            {item.icon ? <Icon name={item.icon} size={size === 'sm' ? 14 : 16} color={on ? 'color' : 'muted'} /> : null}
            <Text fontSize={size === 'sm' ? '2' : '3'} fontWeight="500" color={on ? 'color' : 'muted'} transition="quick" numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </RNView>
    </RNView>
  );
}
