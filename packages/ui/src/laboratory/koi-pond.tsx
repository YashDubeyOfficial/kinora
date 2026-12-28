/**
 * @title Koi Pond
 * @category Liquid
 * @description Fish that wander until you touch the water, then come to see what it was.
 * @tags skia, simulation, touch
 * @keep the spine, where each joint simply follows the one in front
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface KoiPondProps {
  /** @default 6 */
  fish?: number;
}

interface Fish {
  spine: [number, number][];
  way: number;
  speed: number;
  s: number;
}

const JOINTS = 12;
/** Half the width of the body at each joint. */
const BODY = [7, 11.5, 13.5, 14, 13.5, 12, 10, 8, 6, 4.2, 3, 2.2];

export function KoiPond({ fish = 6 }: KoiPondProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const school = useSharedValue<Fish[]>([]);
  const food = useSharedValue({ x: 0, y: 0, until: -1 });
  const rings = useSharedValue<{ x: number; y: number; at: number }[]>([]);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    const t = time.value;
    const all = school.value.length === fish ? school.value : Array.from({ length: fish }, (_, i): Fish => {
      const [x, y, way] = [w * (0.2 + 0.6 * ((i * 0.618) % 1)), h * (0.14 + (0.72 * (i + 0.5)) / fish), i * 2.1];
      const s = 0.8 + ((i * 37) % 10) * 0.055;
      return { spine: Array.from({ length: JOINTS }, (__, j): [number, number] => [x - Math.cos(way) * j * 9 * s, y - Math.sin(way) * j * 9 * s]), way, speed: 40, s };
    });
    const called = food.value.until > t;
    school.value = all.map((f, i) => {
      const [x, y] = f.spine[0];
      let goal = f.way + Math.sin(t * 0.7 + i * 2.3) * 0.9;
      let hurry = 38 + 14 * Math.sin(t * 0.5 + i);
      if (called) {
        const d = Math.hypot(food.value.x - x, food.value.y - y);
        if (d > 44) goal = Math.atan2(food.value.y - y, food.value.x - x);
        hurry = d > 44 ? 125 : 30;
      } else {
        // Near the edge they turn back toward the middle.
        const m = 70;
        if (x < m || x > w - m || y < m || y > h - m) goal = Math.atan2(h / 2 - y, w / 2 - x);
      }
      all.forEach((o, j) => {
        const [dx, dy] = [x - o.spine[2][0], y - o.spine[2][1]];
        const d = Math.hypot(dx, dy);
        if (j !== i && d < 46 && d > 0.1) goal = Math.atan2(dy, dx);
      });
      let turn = goal - f.way;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const way = f.way + Math.max(-2.4, Math.min(2.4, turn * 2)) * dt;
      const speed = f.speed + (hurry - f.speed) * Math.min(1, dt * 2);
      const swim = way + Math.sin(t * (3 + speed * 0.05) + i) * 0.24;
      const spine: [number, number][] = [[x + Math.cos(swim) * speed * dt, y + Math.sin(swim) * speed * dt]];
      for (let j = 1; j < JOINTS; j++) {
        const [a, b] = [spine[j - 1], f.spine[j]];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const d = Math.hypot(dx, dy) || 1;
        spine.push([a[0] + (dx / d) * 9 * f.s, a[1] + (dy / d) * 9 * f.s]);
      }
      return { ...f, spine, way, speed };
    });
    if (rings.value.length && t - rings.value[0].at > 2.4) rings.value = rings.value.slice(1);
  });
  const call = (x: number, y: number) => {
    'worklet';
    food.value = { x, y, until: time.value + 3 };
    const last = rings.value[rings.value.length - 1];
    if (!last || time.value - last.at > 0.22) rings.value = [...rings.value.slice(-7), { x, y, at: time.value }];
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      call(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      call(e.x, e.y);
    },
  });
  const water = mix(series[1], '#0c4a52', 0.72);
  const [shadow, white, orange, black, ring, pad, padDark, fin] = [mix(water, '#041f26', 0.5), '#fff6ec', series[0], '#2a2226', '#ffffff', mix(series[1], '#2f7a34', 0.62), mix(series[1], '#1d5426', 0.75), '#ffe6d4'].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [list, waves, t] = [school.value, rings.value, time.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      for (const layer of [0, 1]) {
        list.forEach((f, i) => {
          const s = f.s;
          const side = (j: number, k: number): [number, number] => {
            'worklet';
            const [a, b] = [f.spine[Math.max(0, j - 1)], f.spine[Math.min(JOINTS - 1, j + 1)]];
            const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [f.spine[j][0] + (-(b[1] - a[1]) / d) * k * s, f.spine[j][1] + ((b[0] - a[0]) / d) * k * s];
          };
          canvas.save();
          if (layer === 0) canvas.translate(9, 14);
          const flap = Math.sin(t * 4 + i) * 3;
          // Fins and tail go under the body.
          paint.setColor(layer ? fin : shadow);
          paint.setAlphaf(layer ? 0.85 : 0.5);
          const [tail, near] = [f.spine[JOINTS - 1], f.spine[JOINTS - 3]];
          const back = Math.atan2(tail[1] - near[1], tail[0] - near[0]);
          const reach = (a: number, r: number): [number, number] => {
            'worklet';
            return [tail[0] + Math.cos(back + a) * r * s, tail[1] + Math.sin(back + a) * r * s];
          };
          canvas.drawPath(Skia.PathBuilder.Make().moveTo(...tail).quadTo(...reach(0.75, 20), ...reach(0.45, 36)).quadTo(...reach(0, 20), ...reach(-0.45, 36)).quadTo(...reach(-0.75, 20), ...tail).close().build(), paint);
          for (const k of [-1, 1]) canvas.drawPath(Skia.PathBuilder.Make().moveTo(...side(2, k * 11)).quadTo(...side(3, k * (30 + flap)), ...side(6, k * (25 + flap))).quadTo(...side(5, k * 14), ...side(4, k * 11)).close().build(), paint);
          const body = Skia.PathBuilder.Make().moveTo(...side(0, 0));
          for (let j = 0; j < JOINTS; j++) body.lineTo(...side(j, BODY[j]));
          for (let j = JOINTS - 1; j >= 0; j--) body.lineTo(...side(j, -BODY[j]));
          const shape = body.close().build();
          paint.setAlphaf(layer ? 1 : 0.5);
          paint.setColor(layer ? (i % 3 === 1 ? orange : white) : shadow);
          canvas.drawPath(shape, paint);
          canvas.drawCircle(...f.spine[0], 7.6 * s, paint);
          if (layer) {
            canvas.save();
            canvas.clipPath(shape, 1, true);
            paint.setColor(i % 3 === 1 ? white : i % 3 === 2 ? black : orange);
            for (let k = 0; k < 3; k++) canvas.drawCircle(...side(2 + k * 3 + (i % 2), (k % 2 ? 5 : -4)), (10 - k * 1.6) * s, paint);
            canvas.restore();
            paint.setColor(black);
            for (const k of [-1, 1]) canvas.drawCircle(...side(0, k * 5.4), 1.8 * s, paint);
          }
          paint.setAlphaf(1);
          canvas.restore();
        });
      }
      paint.setStyle(1);
      paint.setColor(ring);
      for (const r of waves) {
        const age = (t - r.at) / 2.4;
        for (const lag of [0, 0.16]) {
          const k = age - lag;
          if (k <= 0 || k >= 1) continue;
          paint.setAlphaf((1 - k) * 0.5);
          paint.setStrokeWidth(3 * (1 - k) + 0.5);
          canvas.drawCircle(r.x, r.y, 8 + k * 120, paint);
        }
      }
      paint.setStyle(0);
      paint.setAlphaf(1);
      for (const [px, py, r, a] of [[0.1, 0.12, 52, 0.6], [0.29, 0.06, 32, 2.4], [0.93, 0.8, 60, 4], [0.73, 0.9, 36, 5.2], [0.95, 0.42, 26, 3]]) {
        const [x, y] = [w * px + Math.sin(t * 0.5 + r) * 3, h * py + Math.cos(t * 0.4 + r) * 3];
        const leaf = (rr: number, dx: number, dy: number) => {
          'worklet';
          const p = Skia.PathBuilder.Make().moveTo(x + dx, y + dy);
          for (let k = 0; k <= 26; k++) p.lineTo(x + dx + Math.cos(a + 0.22 + (k / 26) * 5.84) * rr, y + dy + Math.sin(a + 0.22 + (k / 26) * 5.84) * rr);
          canvas.drawPath(p.close().build(), paint);
        };
        paint.setColor(padDark);
        leaf(r, 2, 5);
        paint.setColor(pad);
        leaf(r, 0, 0);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Pond with fish. Touch the water to call them." hint="Touch the water" hintColor="#ffffffcc" background={water}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
