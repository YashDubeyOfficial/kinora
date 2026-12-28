/**
 * @title Checkbox
 * @category Inputs
 * @description The box fills from the middle, then the tick draws itself.
 * @tags svg, spring
 * @keep the tick starting after the fill
 */
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { createAnimatedComponent, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { ease, spring, Text, useTheme } from '../design';

const AnimatedPath = createAnimatedComponent(Path);
const LENGTH = 22;

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Text beside the box. It is part of the touch target. */
  label?: string;
  /** Box size in points. @default 24 */
  size?: number;
  /** @default false */
  disabled?: boolean;
}

export function Checkbox({ checked, onCheckedChange, label, size = 24, disabled = false }: CheckboxProps) {
  const theme = useTheme();
  const fill = useSharedValue(checked ? 1 : 0);
  const tick = useSharedValue(checked ? 1 : 0);
  useEffect(() => {
    fill.value = withSpring(checked ? 1 : 0, spring(checked ? 'bouncy' : 'quick'));
    tick.value = checked ? withDelay(90, withTiming(1, { duration: 260, easing: ease.out })) : withTiming(0, { duration: 120 });
  }, [checked]);
  const inside = useAnimatedStyle(() => ({ opacity: Math.min(1, fill.value * 2), transform: [{ scale: fill.value }] }));
  const draw = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - tick.value) }));
  return (
    <Pressable
      onPress={() => onCheckedChange?.(!checked)}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={checked} aria-disabled={disabled}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: disabled ? 0.45 : 1 }}
    >
      <Animated.View style={{ width: size, height: size, borderRadius: size * 0.3, borderWidth: 1.5, borderColor: checked ? theme['accent-9'] : theme['color-7'], overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size * 0.3, backgroundColor: theme['accent-9'] }, inside]} />
        <View>
        <Svg width={size * 0.78} height={size * 0.78} viewBox="0 0 24 24">
          <AnimatedPath d="M5 12.5 10 17.5 19.5 7" fill="none" stroke={theme['on-accent']} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[LENGTH, LENGTH]} animatedProps={draw} />
        </Svg>
        </View>
      </Animated.View>
      {label ? <Text fontSize="4">{label}</Text> : null}
    </Pressable>
  );
}
