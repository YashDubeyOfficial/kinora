/**
 * @title Particle Shapes
 * @category Space
 * @description One swarm of dots that becomes a ring, a heart, a cube and a star. Tap for the next, drag to turn.
 * @tags skia, 3d, particles, morph
 * @keep every dot leaving at a slightly different moment
 */
import { useMemo } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useSeconds, useStage } from './kit';

type Point = [number, number, number];
// Even spacing without a pattern. Plain random numbers leave clumps and holes.
const STEP = [0, 0.8191725, 0.6710436, 0.5497005];
const rnd = (i: number, k: number) => (0.5 + (i + 1) * STEP[k]) % 1;

/** Each shape is a list of points inside a box from -1 to 1. */
const SHAPES: ((i: number, n: number) => Point)[] = [
  (i, n) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r];
  },
  (i) => {
    const [u, v] = [rnd(i, 1) * Math.PI * 2, rnd(i, 2) * Math.PI * 2];
    return [(0.78 + 0.3 * Math.cos(v)) * Math.cos(u), 0.3 * Math.sin(v), (0.78 + 0.3 * Math.cos(v)) * Math.sin(u)];
  },
  (i) => {
    const t = rnd(i, 1) * Math.PI * 2;
    const s = Math.sqrt(rnd(i, 2));
    return [(16 * Math.sin(t) ** 3 * s) / 17, (-(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s) / 17, (rnd(i, 3) - 0.5) * 0.7 * Math.sqrt(1 - s * s * 0.95)];
  },
  (i, n) => {
    // A square grid on each of the six faces.
    const k = Math.ceil(Math.sqrt(n / 6));
    const j = Math.floor(i / 6);
    const u = ((j % k) / (k - 1)) * 1.4 - 0.7;
    const v = (Math.floor(j / k) / (k - 1)) * 1.4 - 0.7;
    const w = i % 2 ? 0.7 : -0.7;
    return i % 3 === 0 ? [w, u, v] : i % 3 === 1 ? [u, w, v] : [u, v, w];
  },
  (i) => {
    const t = rnd(i, 1) * Math.PI * 2;
    const corner = Math.abs(((t / (Math.PI * 2)) * 5) % 1 - 0.5) * 2;
    const edge = 0.42 + 0.58 * corner ** 1.7;
    const s = Math.sqrt(rnd(i, 2));
    return [Math.sin(t) * edge * s, -Math.cos(t) * edge * s, (rnd(i, 3) - 0.5) * 0.5 * (1 - s)];
  },
];

export interface ParticleShapesProps {
  /** @default 620 */
  count?: number;
  /** Size of a dot. @default 3 */
  dot?: number;
}

export function ParticleShapes({ count = 620, dot = 3 }: ParticleShapesProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const { yaw, pitch, pan } = useOrbit(0.35, 0.4);
  const from = useSharedValue(0);
  const to = useSharedValue(1);
  const t = useSharedValue(1);
  const shapes = useMemo(() => SHAPES.map((shape) => Array.from({ length: count }, (_, i) => shape(i, count))), [count]);
  const inks = [0, 0.33, 0.66, 1].map((k) => [Skia.Color(mix(theme.background, series[0], 0.3 + k * 0.7)), Skia.Color(mix(theme.background, series[2], 0.3 + k * 0.7))]);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || t.value < 1) return;
      from.value = to.value;
      to.value = (to.value + 1) % 5;
      t.value = 0;
      t.value = withTiming(1, { duration: 1500, easing: Easing.linear });
    },
  });
  const picture = useDerivedValue(() => {
    const [a, b] = [shapes[from.value], shapes[to.value]];
    const [k, turn, tip] = [t.value, yaw.value + Math.sin(time.value * 0.5) * 0.45, pitch.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const scale = Math.min(size.width, size.height) * 0.38;
      for (let i = 0; i < a.length; i++) {
        const late = (i % 37) / 37;
        const u = Math.min(1, Math.max(0, k * 1.6 - late * 0.6));
        const e = u * u * (3 - 2 * u);
        const swirl = Math.sin(u * Math.PI);
        const grow = 1 + swirl * (0.25 + late * 0.35);
        const [x, y, z] = orbit((a[i][0] + (b[i][0] - a[i][0]) * e) * grow, (a[i][1] + (b[i][1] - a[i][1]) * e) * grow, (a[i][2] + (b[i][2] - a[i][2]) * e) * grow, turn + swirl * 1.2, tip);
        const zoom = 3 / (3 + z);
        const near = Math.min(3, Math.max(0, Math.round((1 - z) * 1.5)));
        paint.setColor(inks[near][i % 5 === 0 ? 1 : 0]);
        canvas.drawCircle(size.width / 2 + x * scale * zoom, size.height / 2 + y * scale * zoom, dot * zoom * (0.55 + near * 0.18), paint);
      }
    });
  });
  const gesture = useSimultaneousGestures(pan, tap);
  return (
    <Stage onLayout={onLayout} gesture={gesture} label="Swarm of dots. Tap to change its shape, drag to turn." hint="Tap to change shape, drag to turn" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
