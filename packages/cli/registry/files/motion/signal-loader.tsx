/**
 * @title Signal Loader
 * @category Loaders
 * @description Three arcs swing up in turn, like a phone looking for a signal.
 * @tags loop, loading, svg
 * @keep the small delay between the arcs
 */
import Animated, { createAnimatedComponent, useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../design';
import { useLoop } from './loop';

const AnimatedPath = createAnimatedComponent(Path);

export interface SignalLoaderProps {
  /** @default 120 */
  size?: number;
  /** @default 3 */
  arcs?: number;
  /** @default 1700 */
  duration?: number;
}

export function SignalLoader({ size = 120, arcs = 3, duration = 1700 }: SignalLoaderProps) {
  const theme = useTheme();
  const t = useLoop(duration, { rest: 0.5 });
  return (
    <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel="Looking for a signal">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={80} r={6} fill={theme['accent-9']} />
        {Array.from({ length: arcs }, (_, i) => <Arc key={i} t={t} i={i} r={20 + (i * 48) / arcs} color={theme['accent-9']} back={theme['color-4']} />)}
      </Svg>
    </Animated.View>
  );
}

function Arc({ t, i, r, color, back }: { t: SharedValue<number>; i: number; r: number; color: string; back: string }) {
  const s = r * Math.SQRT1_2;
  const d = `M${50 - s} ${80 - s}A${r} ${r} 0 0 1 ${50 + s} ${80 - s}`;
  const long = (r * Math.PI) / 2 + 9;
  const props = useAnimatedProps(() => {
    // In from the left, a rest in the middle, out to the right.
    const p = Math.max(0, Math.min(1, t.value * 1.5 - i * 0.13));
    const q = p < 0.5 ? 1 - (1 - p * 2) ** 3 : 1 + (p * 2 - 1) ** 3;
    return { strokeDashoffset: long * (1 - q) };
  });
  return (
    <>
      <Path d={d} stroke={back} strokeWidth={8} strokeLinecap="round" fill="none" />
      <AnimatedPath d={d} stroke={color} strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={[long, long]} animatedProps={props} />
    </>
  );
}
