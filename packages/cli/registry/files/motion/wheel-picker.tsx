/**
 * @title Wheel Picker
 * @category Loops
 * @description A drum of options you spin with a thumb. Rows bend away at the top and bottom and it stops on a whole one.
 * @tags gesture, 3d
 * @keep rows placed on a real cylinder, and the flick running on before it settles
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, useConfig, useTheme } from '../design';
import { offsetOf, useReel } from './core';

export interface WheelPickerProps {
  options: readonly string[];
  /** Index of the chosen option. */
  value: number;
  onValueChange?: (index: number) => void;
  /** Row height. @default 42 */
  rowHeight?: number;
  /** Rows you can see. Use an odd number. @default 5 */
  visible?: number;
  /** Goes round without an end. @default false */
  loop?: boolean;
  /** Spoken name for screen readers. */
  label?: string;
}

export function WheelPicker({ options, value, onValueChange, rowHeight = 42, visible = 5, loop = false, label }: WheelPickerProps) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const { position, pan, index, a11y } = useReel({ count: options.length, distance: rowHeight, initial: value, loop, vertical: true, onIndexChange: onValueChange });
  useEffect(() => {
    if (value !== index) position.value = withSpring(position.value + offsetOf(value, position.value, options.length, loop), spring('slow'));
  }, [value]);
  const height = rowHeight * visible * 0.92;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View {...a11y} accessibilityLabel={label} accessibilityValue={{ text: options[index] }} style={{ flex: 1, height, justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, height: rowHeight, borderRadius: tokens.radius['3'], backgroundColor: theme['color-3'] }} />
        {options.map((o, i) => (
          <Row key={o + i} label={o} index={i} on={i === index} {...{ position, count: options.length, loop, rowHeight, visible }} />
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

function Row({ label, index, on, position, count, loop, rowHeight, visible }: { label: string; index: number; on: boolean; position: SharedValue<number>; count: number; loop: boolean; rowHeight: number; visible: number }) {
  // Rows sit on a drum whose front half shows `visible` rows.
  const step = Math.PI / (visible + 1);
  const radius = rowHeight / step;
  const style = useAnimatedStyle(() => {
    const angle = offsetOf(index, position.value, count, loop) * step;
    const hidden = Math.abs(angle) > Math.PI / 2;
    return { opacity: hidden ? 0 : Math.cos(angle) ** 1.4, transform: [{ perspective: 700 }, { translateY: Math.sin(angle) * radius }, { rotateX: `${-angle}rad` }, { scale: 0.86 + 0.14 * Math.cos(angle) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, height: rowHeight, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text fontSize="6" fontWeight={on ? '600' : '400'} fontVariant={['tabular-nums']} numberOfLines={1}>{label}</Text>
    </Animated.View>
  );
}
