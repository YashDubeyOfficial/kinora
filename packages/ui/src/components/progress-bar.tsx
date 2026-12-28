/**
 * @title Progress Bar
 * @category Feedback
 * @description A bar that springs to its value. With no value it runs back and forth until you have one.
 * @tags spring, loop
 * @keep the fill keeping its position when it goes from waiting to a real value
 */
import { useEffect, useState } from 'react';
import { View as RNView } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { spring, Text, useTheme } from '../design';

export interface ProgressBarProps {
  /** 0 to 100. Leave it out while the length is unknown. */
  value?: number;
  /** Text above the bar, and the spoken name. */
  label?: string;
  /** Shows the percentage at the end of the label row. @default true */
  showValue?: boolean;
  /** @default 8 */
  thickness?: number;
}

export function ProgressBar({ value, label, showValue = true, thickness = 8 }: ProgressBarProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const start = useSharedValue(0);
  const end = useSharedValue(0);
  const waiting = value === undefined;
  useEffect(() => {
    if (waiting) {
      start.value = 0;
      end.value = 0.3;
      start.value = withRepeat(withTiming(0.7, { duration: 900, easing: Easing.inOut(Easing.cubic) }), -1, true);
      end.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
      return () => {
        cancelAnimation(start);
        cancelAnimation(end);
      };
    }
    start.value = withSpring(0, spring('medium'));
    end.value = withSpring(Math.min(100, Math.max(0, value)) / 100, spring('slow'));
  }, [waiting, value]);
  const fill = useAnimatedStyle(() => ({ width: Math.max(0, end.value - start.value) * width, transform: [{ translateX: start.value * width }] }));
  return (
    <RNView accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={waiting ? undefined : Math.round(value)} aria-valuetext={waiting ? 'Working' : undefined} style={{ width: '100%', gap: 8 }}>
      {label ? (
        <RNView style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text fontSize="3" fontWeight="500">{label}</Text>
          {showValue && !waiting ? <Text fontSize="3" color="muted" fontVariant={['tabular-nums']}>{`${Math.round(value)}%`}</Text> : null}
        </RNView>
      ) : null}
      <RNView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: thickness, borderRadius: thickness / 2, backgroundColor: theme['color-4'], overflow: 'hidden' }}>
        <Animated.View style={[{ height: '100%', borderRadius: thickness / 2, backgroundColor: theme['accent-9'] }, fill]} />
      </RNView>
    </RNView>
  );
}
