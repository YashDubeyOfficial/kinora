/**
 * @title Shatter Glass
 * @category Physics
 * @description Tap the picture. It cracks from your finger outward and falls away to show the one behind.
 * @tags skia, particles, touch
 * @keep the pieces nearest the finger going first
 */
import { Skia, type SkCanvas, type SkPaint } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface ShatterGlassProps {
  /** Cracks running out from the finger. @default 13 */
  spokes?: number;
}

const RINGS = [0, 0.1, 0.24, 0.46, 0.8, 1.5];

interface Shard {
  points: [number, number][];
  cx: number;
  cy: number;
  far: number;
  seed: number;
}

export function ShatterGlass({ spokes = 13 }: ShatterGlassProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const scene = useSharedValue(0);
  const shards = useSharedValue<Shard[]>([]);
  const t = useSharedValue(0);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || (t.value > 0 && t.value < 1.1)) return;
      const long = Math.hypot(size.width, size.height);
      const rand = (n: number) => {
        'worklet';
        const s = Math.sin(n * 91.3 + e.x * 0.7 + e.y) * 43758.5;
        return s - Math.floor(s);
      };
      // Rings and spokes, each corner nudged off its place, make believable cracks.
      const corner = (ring: number, spoke: number): [number, number] => {
        'worklet';
        const s = spoke % spokes;
        const a = ((s + (rand(s * 3.1 + ring) - 0.5) * 0.7) / spokes) * Math.PI * 2;
        const r = ring === 0 ? 0 : RINGS[ring] * long * (ring === RINGS.length - 1 ? 1 : 0.8 + rand(s * 7.7 + ring * 2.3) * 0.45);
        return [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r];
      };
      const list: Shard[] = [];
      for (let ring = 0; ring < RINGS.length - 1; ring++) {
        for (let s = 0; s < spokes; s++) {
          const [a, b, c, d] = [corner(ring, s), corner(ring + 1, s), corner(ring + 1, s + 1), corner(ring, s + 1)];
          const parts = ring === 0 ? [[a, b, c]] : rand(ring * 31 + s) > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
          for (const points of parts) {
            const [cx, cy] = [(points[0][0] + points[1][0] + points[2][0]) / 3, (points[0][1] + points[1][1] + points[2][1]) / 3];
            list.push({ points, cx, cy, far: Math.hypot(cx - e.x, cy - e.y) / long, seed: rand(list.length + 5) });
          }
        }
      }
      shards.value = list;
      scene.value += 1;
      t.value = 0.0001;
      t.value = withTiming(2.2, { duration: 2200, easing: Easing.linear });
    },
  });
  const looks = series.map((c, i) => {
    const o = series[(i + 2) % series.length];
    return [mix(c, '#ffffff', 0.55), mix(c, '#ffffff', 0.05), mix(o, '#ffffff', 0.12), mix(o, '#000000', 0.25)].map((k) => Skia.Color(k));
  });
  const white = Skia.Color('#ffffff');
  const paintScene = (canvas: SkCanvas, paint: SkPaint, n: number) => {
    'worklet';
    const { width: w, height: h } = size;
    const [sky, sun, hill, near] = looks[(n * 2) % looks.length];
    paint.setStyle(0);
    paint.setColor(sky);
    canvas.drawRect(Skia.XYWHRect(0, 0, w, h), paint);
    paint.setColor(sun);
    canvas.drawCircle(w * (n % 2 ? 0.3 : 0.66), h * 0.32, w * 0.2, paint);
    paint.setColor(hill);
    canvas.drawCircle(w * (n % 2 ? 0.95 : 0.1), h * 1.02, w * 0.8, paint);
    paint.setColor(near);
    canvas.drawCircle(w * (n % 2 ? 0.2 : 0.85), h * 1.12, w * 0.82, paint);
  };
  const picture = useDerivedValue(() => {
    const [time, n, list] = [t.value, scene.value, shards.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      paintScene(canvas, paint, n);
      if (time <= 0 || time >= 2.2) return;
      for (const s of list) {
        const age = Math.max(0, time - 0.16 - s.far * 0.75);
        const y = s.cy + 1500 * age * age - 60 * age;
        if (y - s.cy > size.height * 1.3) continue;
        const path = Skia.PathBuilder.Make().moveTo(...s.points[0]).lineTo(...s.points[1]).lineTo(...s.points[2]).close().build();
        canvas.save();
        canvas.translate(s.cx + (s.seed - 0.5) * 220 * age, y);
        canvas.rotate((s.seed - 0.5) * 260 * age, 0, 0);
        canvas.scale(1 - Math.min(0.35, age * 0.3), Math.cos(age * (2 + s.seed * 3)));
        canvas.translate(-s.cx, -s.cy);
        canvas.clipPath(path, 1, true);
        paintScene(canvas, paint, n - 1);
        // The cracks run outward before anything moves.
        if (time > s.far * 0.4) {
          paint.setColor(white);
          paint.setAlphaf(0.1 + s.seed * 0.14);
          canvas.drawPath(path, paint);
          paint.setStyle(1);
          paint.setStrokeWidth(2);
          paint.setColor(white);
          paint.setAlphaf(0.75);
          canvas.drawPath(path, paint);
          paint.setAlphaf(1);
        }
        canvas.restore();
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Picture behind glass. Tap to break it." hint="Tap to break it" hintColor="#ffffff" background={series[0]}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
