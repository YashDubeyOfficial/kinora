/**
 * @title Hop Loader
 * @category Loaders
 * @description Bars take turns: the last one hops over the rest to the front.
 * @tags loop, loading
 * @keep the hop being an arc and not a slide
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { useLoop } from './loop';

export interface HopLoaderProps {
  /** @default 4 */
  count?: number;
  /** @default 18 */
  size?: number;
  /** Milliseconds for one hop. @default 620 */
  duration?: number;
}

export function HopLoader({ count = 4, size = 18, duration = 620 }: HopLoaderProps) {
  const t = useLoop(duration * count, { rest: 0 });
  const step = size * 1.7;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ width: step * count - size * 0.7, height: size * 4, justifyContent: 'flex-end' }}>
      {Array.from({ length: count }, (_, i) => <Bar key={i} {...{ i, count, size, step, t }} />)}
    </View>
  );
}

function Bar({ i, count, size, step, t }: { i: number; count: number; size: number; step: number; t: SharedValue<number> }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const turn = (t.value * count) % count;
    const done = Math.floor(turn);
    const raw = turn - done;
    const p = raw * raw * (3 - 2 * raw);
    const slot = (i + done) % count;
    const hops = slot === count - 1;
    return { transform: [{ translateX: (hops ? slot * (1 - p) : slot + p) * step }, { translateY: hops ? -Math.sin(Math.PI * p) * size * 2 : 0 }, { rotate: hops ? `${-180 * p}deg` : '0deg' }] };
  });
  return <Animated.View style={[{ position: 'absolute', bottom: 0, width: size, height: size, borderRadius: size * 0.32, backgroundColor: theme['accent-9'] }, style]} />;
}
