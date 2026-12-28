/**
 * @title Lightning Arc
 * @category Light
 * @description Two metal balls with a current between them. Pull them apart until it lets go.
 * @tags skia, touch, glow
 * @keep splitting each stretch in half and nudging the middle, which is where the shape comes from
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface LightningArcProps {
  /** How far off the straight line it wanders. @default 1 */
  wander?: number;
  /** Side branches. @default 5 */
  branches?: number;
}

type P = [number, number];

const rand = (n: number) => {
  'worklet';
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function bolt(a: P, b: P, seed: number, wander: number): P[] {
  'worklet';
  let list: P[] = [a, b];
  let off = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.16 * wander;
  for (let level = 0; level < 6; level++) {
    const next: P[] = [list[0]];
    for (let i = 1; i < list.length; i++) {
      const [p, q] = [list[i - 1], list[i]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const k = (rand(seed + level * 57.3 + i * 3.17) - 0.5) * 2 * off;
      next.push([(p[0] + q[0]) / 2 - ((q[1] - p[1]) / long) * k, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / long) * k], q);
    }
    list = next;
    off *= 0.52;
  }
  return list;
}

export function LightningArc({ wander = 1, branches = 5 }: LightningArcProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const ends = useSharedValue<P[]>([]);
  const held = useSharedValue(-1);
  const power = useSharedValue(1);
  useFrameCallback(() => {
    if (size.width === 0) return;
    if (ends.value.length === 0) ends.value = [[size.width * 0.28, size.height * 0.28], [size.width * 0.72, size.height * 0.62]];
    const [a, b] = ends.value;
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) / size.height;
    // Too far apart and it breaks. Closer again and it catches.
    const goal = far > (power.value > 0.5 ? 0.68 : 0.58) ? 0 : 1;
    power.value += (goal - power.value) * 0.18;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const d = ends.value.map(([x, y]) => Math.hypot(x - e.x, y - e.y));
      held.value = d[0] < d[1] ? 0 : 1;
    },
    onUpdate: (e) => {
      'worklet';
      ends.value = ends.value.map(([x, y], i): P => (i === held.value ? [Math.max(30, Math.min(size.width - 30, x + e.changeX)), Math.max(50, Math.min(size.height - 90, y + e.changeY))] : [x, y]));
    },
  });
  const [glow, core, metal, shine, dark] = [mix(theme['accent-9'], '#8aa8ff', 0.45), '#ffffff', '#9aa3c2', '#eef1ff', '#434b69'].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [list, t, on] = [ends.value, time.value, power.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      if (list.length < 2) return;
      const [a, b] = list;
      if (on > 0.04) {
        paint.setStyle(1);
        paint.setStrokeCap(1);
        paint.setStrokeJoin(1);
        const stroke = (points: P[], thick: number, bright: number) => {
          'worklet';
          const path = Skia.PathBuilder.Make().moveTo(...points[0]);
          for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
          const shape = path.build();
          paint.setColor(glow);
          for (const [w, alpha] of [[26, 0.06], [15, 0.1], [7, 0.3]]) {
            paint.setStrokeWidth(w * thick);
            paint.setAlphaf(alpha * bright);
            canvas.drawPath(shape, paint);
          }
          paint.setColor(core);
          paint.setAlphaf(bright);
          paint.setStrokeWidth(2.4 * thick);
          canvas.drawPath(shape, paint);
        };
        // Two bolts fade into each other instead of flashing on and off.
        const beat = t * 9;
        for (const turn of [0, 1]) {
          const step = Math.floor(beat + turn * 0.5);
          const age = (beat + turn * 0.5) % 1;
          const bright = Math.sin(age * Math.PI) * 0.85 * on;
          if (bright < 0.03) continue;
          const seed = step * 13.7 + turn * 500;
          const main = bolt(a, b, seed, wander);
          stroke(main, 1, bright);
          for (let i = 0; i < branches; i++) {
            const from = main[Math.floor((0.12 + rand(seed + i * 7.7) * 0.7) * (main.length - 1))];
            const long = Math.hypot(b[0] - a[0], b[1] - a[1]) * (0.12 + rand(seed + i * 3.3) * 0.2);
            const way = Math.atan2(b[1] - a[1], b[0] - a[0]) + (rand(seed + i * 5.1) - 0.5) * 2.2;
            stroke(bolt(from, [from[0] + Math.cos(way) * long, from[1] + Math.sin(way) * long], seed + i * 31, wander), 0.5, bright * 0.7);
          }
        }
        paint.setStyle(0);
      }
      for (const [x, y] of list) {
        paint.setColor(glow);
        for (const [r, alpha] of [[58, 0.07], [42, 0.12]]) {
          paint.setAlphaf(alpha * on);
          canvas.drawCircle(x, y, r + Math.sin(t * 11) * 2, paint);
        }
        paint.setAlphaf(1);
        paint.setColor(dark);
        canvas.drawCircle(x, y, 27, paint);
        paint.setColor(metal);
        canvas.drawCircle(x - 2, y - 2.5, 23, paint);
        paint.setColor(shine);
        canvas.drawCircle(x - 9, y - 10, 6, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Electric arc between two balls. Drag one to move it." hint="Drag a ball" hintColor="#ffffff99" background="#0c0e1c">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
