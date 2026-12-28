/**
 * @title Shimmer Text
 * @category Type
 * @description A band of light travels through the letters, for a line that says something is on its way.
 * @tags loop, text, loading
 * @keep the pause between two passes
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Text, useTheme } from '../design';
import { useLoop } from './loop';

export interface ShimmerTextProps {
  /** @default 'Thinking it over' */
  children?: string;
  /** Milliseconds for one pass. @default 1800 */
  duration?: number;
  /** Letters lit at once. @default 5 */
  spread?: number;
  /** @default 30 */
  size?: number;
}

export function ShimmerText({ children = 'Thinking it over', duration = 1800, spread = 5, size = 30 }: ShimmerTextProps) {
  const t = useLoop(duration, { rest: 1 });
  const letters = [...children];
  return (
    <View accessible accessibilityLabel={children} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
      {letters.map((letter, i) => <Letter key={i} {...{ letter, t, spread, size, i, count: letters.length }} />)}
    </View>
  );
}

function Letter({ letter, t, i, count, spread, size }: { letter: string; t: SharedValue<number>; i: number; count: number; spread: number; size: number }) {
  const theme = useTheme();
  const lit = useAnimatedStyle(() => {
    // The head runs past both ends, which leaves a short rest.
    const head = t.value * (count + spread * 4) - spread * 2;
    return { opacity: Math.max(0, 1 - Math.abs(head - i) / spread) };
  });
  const type = { fontSize: size, lineHeight: size * 1.3 };
  return (
    <View>
      <Text fontFamily="heading" fontWeight="600" color={theme['color-7']} style={type}>{letter === ' ' ? '\u00a0' : letter}</Text>
      <Animated.View style={[{ position: 'absolute' }, lit]}><Text fontFamily="heading" fontWeight="600" color={theme['accent-9']} style={type}>{letter}</Text></Animated.View>
    </View>
  );
}
