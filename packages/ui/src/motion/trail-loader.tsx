/**
 * @title Trail Loader
 * @category Loaders
 * @description Dots chase each other along a curve and shrink toward the tail. Four shapes.
 * @tags loop, loading, curve
 * @keep the tail fading by size as well as strength
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { useLoop } from './loop';

export interface TrailLoaderProps {
  /** @default 'infinity' */
  shape?: 'infinity' | 'clover' | 'circle' | 'heart';
  /** @default 130 */
  size?: number;
  /** @default 22 */
  dots?: number;
  /** @default 2200 */
  duration?: number;
}

export function TrailLoader({ shape = 'infinity', size = 130, dots = 22, duration = 2200 }: TrailLoaderProps) {
  const t = useLoop(duration, { rest: 0.3 });
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: dots }, (_, i) => <Dot key={i} {...{ t, shape, size, tail: i / dots }} />)}
    </View>
  );
}

function Dot({ t, shape, size, tail }: { t: SharedValue<number>; shape: NonNullable<TrailLoaderProps['shape']>; size: number; tail: number }) {
  const theme = useTheme();
  const r = size * 0.4;
  const style = useAnimatedStyle(() => {
    const a = (t.value - tail * 0.42) * Math.PI * 2;
    let [x, y] = [Math.cos(a), Math.sin(a)];
    if (shape === 'infinity') [x, y] = [Math.cos(a), Math.sin(a * 2) * 0.46];
    if (shape === 'clover') [x, y] = [Math.sin(a * 2) * Math.cos(a) * 1.25, Math.sin(a * 2) * Math.sin(a) * 1.25];
    if (shape === 'heart') [x, y] = [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
    return { transform: [{ translateX: x * r }, { translateY: y * r }, { scale: 1 - tail * 0.85 }] };
  });
  return <Animated.View style={[{ position: 'absolute', width: size * 0.12, height: size * 0.12, borderRadius: size, opacity: 1 - tail * 0.8, backgroundColor: theme['accent-9'] }, style]} />;
}
