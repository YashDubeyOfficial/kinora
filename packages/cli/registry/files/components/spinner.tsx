/**
 * @title Spinner
 * @category Feedback
 * @description An arc that stretches and catches up with itself while it turns.
 * @tags svg, loop
 * @keep the two different speeds for turning and stretching
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, createAnimatedComponent, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme, type ThemeKey } from '../design';

const AnimatedCircle = createAnimatedComponent(Circle);

export interface SpinnerProps {
  /** Diameter in points. @default 24 */
  size?: number;
  /** A theme key or any color. @default 'accent-9' */
  color?: ThemeKey | (string & {});
  /** @default 2.5 */
  strokeWidth?: number;
}

export function Spinner({ size = 24, color = 'accent-9', strokeWidth = 2.5 }: SpinnerProps) {
  const theme = useTheme();
  const turn = useSharedValue(0);
  const stretch = useSharedValue(0);
  const r = (size - strokeWidth) / 2;
  const length = 2 * Math.PI * r;
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1);
    stretch.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.bezier(0.6, 0, 0.3, 1) }), -1, true);
    return () => {
      cancelAnimation(turn);
      cancelAnimation(stretch);
    };
  }, []);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  const arc = useAnimatedProps(() => ({ strokeDashoffset: length * (0.82 - stretch.value * 0.5) }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ width: size, height: size }}>
      <Animated.View style={[{ width: size, height: size }, spin]}>
        <Svg width={size} height={size}>
          <AnimatedCircle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={theme[color as ThemeKey] ?? color} strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={[length, length]} animatedProps={arc} />
        </Svg>
      </Animated.View>
    </View>
  );
}
