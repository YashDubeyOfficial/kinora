/**
 * @title Packed Circles
 * @category Generative
 * @description Circles of every size squeeze into one big circle without touching. Tap for a new arrangement.
 * @tags geometry, stagger, random
 * @keep larger circles being placed first
 */
import { useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSeriesColors } from '../design';

export interface PackedCirclesProps {
  /** Most circles to try. @default 90 */
  count?: number;
  /** @default 330 */
  size?: number;
  /** Space between circles. @default 3 */
  gap?: number;
}

interface Dot { x: number; y: number; r: number }

function pack(seed: number, count: number, R: number, gap: number): Dot[] {
  let s = seed * 9301 + 49297;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dots: Dot[] = [];
  for (let tries = 0; dots.length < count && tries < 5200; tries++) {
    const a = random() * Math.PI * 2;
    const d = Math.sqrt(random()) * R;
    const [x, y] = [R + Math.cos(a) * d, R + Math.sin(a) * d];
    // Large ones only fit early. The limit shrinks as the space fills.
    let r = Math.min(R - d, R * 0.3 * Math.exp(-dots.length / 16) + R * 0.05);
    for (const o of dots) r = Math.min(r, Math.hypot(o.x - x, o.y - y) - o.r - gap);
    if (r > R * 0.022) dots.push({ x, y, r });
  }
  return dots;
}

export function PackedCircles({ count = 90, size = 330, gap = 3 }: PackedCirclesProps) {
  const series = useSeriesColors();
  const [seed, setSeed] = useState(4);
  const dots = useMemo(() => pack(seed, count, size / 2, gap), [count, gap, seed, size]);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="New arrangement" onPress={() => setSeed((n) => n + 1)} style={{ width: size, height: size }}>
      {dots.map((o, i) => <Animated.View key={`${seed}-${i}`} entering={ZoomIn.delay(i * 9).springify().damping(12)} style={{ position: 'absolute', left: o.x - o.r, top: o.y - o.r, width: o.r * 2, height: o.r * 2, borderRadius: o.r, backgroundColor: series[(i * 3 + seed) % 5] }} />)}
    </Pressable>
  );
}
