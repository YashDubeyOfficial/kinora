/**
 * @title Growing Tree
 * @category Drawing
 * @description A tree that draws itself, branch by branch, then stands in the wind. Tap to plant another.
 * @tags skia, generative, loop
 * @keep passing the sway down the branches, so the tips move most
 */
import { Skia } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface GrowingTreeProps {
  /** Times it divides. More than 9 gets slow. @default 8 */
  depth?: number;
  /** @default 1 */
  wind?: number;
}

export function GrowingTree({ depth = 8, wind = 1 }: GrowingTreeProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const seed = useSharedValue(3);
  const first = useSharedValue(0);
  const grown = useDerivedValue(() => (reduced ? 1 : Math.min(1, first.value)));
  const start = () => {
    'worklet';
    first.value = 0;
    first.value = withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.quad) });
  };
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      seed.value += 1;
      start();
    },
  });
  const bark = Array.from({ length: depth + 1 }, (_, i) => Skia.Color(mix(mix(theme['accent-9'], '#3d2620', 0.82), mix(theme['accent-9'], '#8a6250', 0.7), i / depth)));
  const [ground, soil] = [Skia.Color(theme['color-3']), Skia.Color(theme['color-5'])];
  const leaves = series.map((c) => [0, 0.22, 0.4].map((k) => Skia.Color(mix(c, '#ffffff', k))));
  const picture = useDerivedValue(() => {
    const [g, t, n] = [grown.value, time.value, seed.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      const base = h * 0.82;
      paint.setColor(ground);
      canvas.drawRect(Skia.XYWHRect(0, base, w, h - base), paint);
      paint.setColor(soil);
      canvas.drawOval(Skia.XYWHRect(w / 2 - 92, base - 9, 184, 20), paint);
      paint.setStrokeCap(1);
      const set = leaves[(n * 2 - 6 + leaves.length * 4) % leaves.length];
      const rand = (k: number) => {
        'worklet';
        const s = Math.sin(k * 78.233 + n * 37.7) * 43758.5453;
        return s - Math.floor(s);
      };
      const tips: [number, number, number, number][] = [];
      // A list of branches still to draw, instead of a function that calls itself.
      const todo: [number, number, number, number, number, number][] = [[w / 2, base, -Math.PI / 2, Math.min(h * 0.17, w * 0.2), 0, 1]];
      while (todo.length) {
        const [x, y, a, long, level, id] = todo.pop()!;
        const k = Math.max(0, Math.min(1, g * (depth + 1.6) - level));
        if (k <= 0) continue;
        const gust = (Math.sin(t * 1.1 + level * 0.45 + id * 0.01) + 0.5 * Math.sin(t * 2.3 + id * 0.05)) * 0.0085 * level * wind;
        const way = a + gust;
        const [ex, ey] = [x + Math.cos(way) * long * k, y + Math.sin(way) * long * k];
        paint.setColor(bark[level]);
        paint.setStrokeWidth(Math.max(1.3, (depth - level + 1) ** 1.45 * 0.72 * (0.5 + k * 0.5)));
        canvas.drawLine(x, y, ex, ey, paint);
        if (level >= depth - 2) tips.push([ex, ey, k * Math.max(0, Math.min(1, (g - 0.62) * 3.4)), id]);
        if (level === depth || k < 1) continue;
        const bend = 0.3 + rand(id) * 0.28;
        todo.push([ex, ey, way - bend + (rand(id * 1.7) - 0.5) * 0.2, long * (0.7 + rand(id * 2.3) * 0.14), level + 1, id * 2]);
        todo.push([ex, ey, way + bend + (rand(id * 3.1) - 0.5) * 0.2, long * (0.7 + rand(id * 4.7) * 0.14), level + 1, id * 2 + 1]);
      }
      for (const [x, y, k, id] of tips) {
        if (k <= 0) continue;
        paint.setColor(set[id % 3]);
        paint.setAlphaf(0.86);
        canvas.drawCircle(x, y, (3.5 + rand(id * 5.3) * 5) * k, paint);
      }
      paint.setAlphaf(1);
    });
  });
  return (
    <Stage
      onLayout={(e) => {
        onLayout(e);
        if (first.value === 0) start();
      }}
      gesture={tap}
      label="A growing tree. Tap to plant another."
      hint="Tap to plant another"
      background={theme.background}
    >
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
