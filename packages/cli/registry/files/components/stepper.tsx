/**
 * @title Stepper
 * @category Inputs
 * @description Adds and removes one at a time. The number rolls the way you are counting, and holding a button speeds it up.
 * @tags spring, hold
 * @keep the roll direction, and the repeat getting faster while held
 */
import { useEffect, useRef } from 'react';
import { View as RNView } from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeOutDown, FadeOutUp } from 'react-native-reanimated';
import { Text, useConfig, useTheme } from '../design';
import { Icon } from './icon';
import { PressScale } from './shared';

export interface StepperProps {
  value: number;
  onValueChange?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 99 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Spoken name for screen readers. */
  label?: string;
}

export function Stepper({ value, onValueChange, min = 0, max = 99, step = 1, label }: StepperProps) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const live = useRef(value);
  const before = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const up = value >= before.current;
  live.current = value;
  useEffect(() => {
    before.current = value;
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const nudge = (by: number) => {
    const next = Math.min(max, Math.max(min, live.current + by));
    if (next !== live.current) onValueChange?.(next);
    return next !== live.current;
  };
  const hold = (by: number, wait = 340) => {
    timer.current = setTimeout(() => {
      if (nudge(by)) hold(by, Math.max(45, wait * 0.78));
    }, wait);
  };
  const button = (icon: 'minus' | 'plus', by: number, off: boolean) => (
    <PressScale
      to={0.88}
      disabled={off}
      onPress={() => nudge(by)}
      onLongPress={() => hold(by, 120)}
      delayLongPress={320}
      onPressOut={() => clearTimeout(timer.current)}
      accessibilityRole="button"
      accessibilityLabel={icon === 'plus' ? 'Increase' : 'Decrease'}
      style={{ width: 40, height: 40, borderRadius: tokens.radius['4'], alignItems: 'center', justifyContent: 'center', backgroundColor: theme['background-strong'], opacity: off ? 0.4 : 1, boxShadow: `0 1px 3px ${theme['shadow-color']}` }}
    >
      <Icon name={icon} size={18} />
    </PressScale>
  );
  return (
    <RNView style={{ alignItems: 'flex-start' }}>
    <RNView accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', padding: 4, borderRadius: tokens.radius['5'], backgroundColor: theme['color-3'] }}>
      {button('minus', -step, value <= min)}
      <RNView style={{ width: 58, height: 40, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Animated.View key={value} entering={(up ? FadeInDown : FadeInUp).duration(170)} exiting={(up ? FadeOutUp : FadeOutDown).duration(130)} style={{ position: 'absolute' }}>
          <Text fontSize="5" fontWeight="600" fontVariant={['tabular-nums']}>{value}</Text>
        </Animated.View>
      </RNView>
      {button('plus', step, value >= max)}
    </RNView>
    </RNView>
  );
}
