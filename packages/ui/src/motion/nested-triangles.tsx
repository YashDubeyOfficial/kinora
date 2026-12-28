/**
 * @title Nested Triangles
 * @category Generative
 * @description Triangles inside triangles, each turning a little later than the one around it.
 * @tags svg, loop, geometry
 * @keep the delay growing toward the center
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';
import { mix, useTheme } from '../design';
import { useLoop } from './loop';

export interface NestedTrianglesProps {
  /** @default 9 */
  count?: number;
  /** @default 300 */
  size?: number;
  /** Milliseconds for one round. @default 6000 */
  duration?: number;
}

export function NestedTriangles({ count = 9, size = 300, duration = 6000 }: NestedTrianglesProps) {
  const t = useLoop(duration, { rest: 0.2 });
  return <View accessible accessibilityLabel="Turning triangles" style={{ width: size, height: size }}>{Array.from({ length: count }, (_, i) => <Ring key={i} {...{ i, count, size, t }} />)}</View>;
}

function Ring({ i, count, size, t }: { i: number; count: number; size: number; t: SharedValue<number> }) {
  const theme = useTheme();
  const r = 48 * (1 - i / count);
  const points = [0, 1, 2].map((k) => `${50 + r * Math.sin((k * Math.PI * 2) / 3)},${50 - r * Math.cos((k * Math.PI * 2) / 3)}`).join(' ');
  const style = useAnimatedStyle(() => {
    // Each ring turns a third of a circle, which lands it back on its own shape.
    const raw = Math.max(0, Math.min(1, t.value * 1.8 - (i / count) * 0.8));
    return { transform: [{ rotate: `${raw * raw * (3 - 2 * raw) * 120}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100"><Polygon points={points} fill={i % 2 ? theme.background : mix(theme['accent-9'], theme['accent-5'], i / count)} strokeLinejoin="round" /></Svg>
    </Animated.View>
  );
}
