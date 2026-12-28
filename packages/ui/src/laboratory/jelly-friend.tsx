/**
 * @title Jelly Friend
 * @category Physics
 * @description A soft square with a face. Pull a corner, throw it at a wall, and it always comes back to itself.
 * @tags skia, physics, gesture
 * @keep pulling every point toward the resting shape, turned to match, instead of using hundreds of springs
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface JellyFriendProps {
  /** Higher springs back faster. @default 1 */
  stiffness?: number;
  /** @default 1 */
  gravity?: number;
}

const SIDE = 6;
const HALF = 78;
/** Points round the outside of a square with soft corners. */
const SHAPE = Array.from({ length: SIDE * 4 }, (_, i) => {
  const a = (i / (SIDE * 4)) * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = HALF / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25;
  return [c * r, s * r];
});

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function JellyFriend({ stiffness = 1, gravity = 1 }: JellyFriendProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const dots = useSharedValue<Dot[]>([]);
  const held = useSharedValue({ i: -1, x: 0, y: 0, dx: 0, dy: 0 });
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    const steps = 4;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000 / steps;
    let list = dots.value.map((p) => ({ ...p }));
    if (list.length === 0) list = SHAPE.map(([x, y]) => ({ x: w / 2 + x, y: h * 0.3 + y, vx: 60, vy: 0 }));
    const f = held.value;
    const floor = h - 96;
    for (let s = 0; s < steps; s++) {
      const n = list.length;
      let [cx, cy, re, im] = [0, 0, 0, 0];
      for (const p of list) {
        cx += p.x / n;
        cy += p.y / n;
      }
      list.forEach((p, i) => {
        const [sx, sy] = SHAPE[i];
        re += (p.x - cx) * sx + (p.y - cy) * sy;
        im += (p.y - cy) * sx - (p.x - cx) * sy;
      });
      const turn = Math.atan2(im, re);
      const [c, k] = [Math.cos(turn), Math.sin(turn)];
      list.forEach((p, i) => {
        const [sx, sy] = SHAPE[i];
        const [gx, gy] = [cx + sx * c - sy * k, cy + sx * k + sy * c];
        const near = [list[(i + 1) % n], list[(i + n - 1) % n]];
        const [vx, vy] = [(near[0].vx + near[1].vx) / 2, (near[0].vy + near[1].vy) / 2];
        p.vx += ((gx - p.x) * 190 * stiffness + (vx - p.vx) * 9) * dt;
        p.vy += ((gy - p.y) * 190 * stiffness + (vy - p.vy) * 9 + 1300 * gravity) * dt;
        if (f.i >= 0) {
          const away = Math.min(Math.abs(i - f.i), n - Math.abs(i - f.i));
          const pull = Math.exp(-(away * away) / 7);
          p.vx += ((f.x + f.dx - list[f.i].x) * 620 * pull - p.vx * 12 * pull) * dt;
          p.vy += ((f.y + f.dy - list[f.i].y) * 620 * pull - p.vy * 12 * pull) * dt;
        }
      });
      for (const p of list) {
        p.vx = Math.max(-2600, Math.min(2600, p.vx * 0.9985));
        p.vy = Math.max(-2600, Math.min(2600, p.vy * 0.9985));
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 6 || p.x > w - 6) {
          p.x = Math.max(6, Math.min(w - 6, p.x));
          p.vx *= -0.35;
        }
        if (p.y > floor) {
          p.y = floor;
          p.vy *= -0.2;
          p.vx *= 0.94;
        }
        if (p.y < 6) {
          p.y = 6;
          p.vy *= -0.35;
        }
      }
    }
    dots.value = list;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      let [best, near] = [-1, 1e9];
      dots.value.forEach((p, i) => {
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < near) [best, near] = [i, d];
      });
      if (near > 110) return;
      held.value = { i: best, x: e.x, y: e.y, dx: dots.value[best].x - e.x, dy: dots.value[best].y - e.y };
    },
    onUpdate: (e) => {
      'worklet';
      held.value = { ...held.value, x: e.x, y: e.y };
    },
    onFinalize: () => {
      'worklet';
      held.value = { ...held.value, i: -1 };
    },
  });
  const [body, edge, face, ground] = [theme['accent-9'], mix(theme['accent-9'], '#000000', 0.16), '#1c1714', theme['color-4']].map((c) => Skia.Color(c));
  const cheek = Skia.Color(mix(theme['accent-9'], '#ffffff', 0.35));
  const picture = useDerivedValue(() => {
    const [list, f, t] = [dots.value, held.value, time.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const n = list.length;
      if (n === 0) return;
      const floor = size.height - 90;
      const [cx, cy] = [list.reduce((s, p) => s + p.x, 0) / n, list.reduce((s, p) => s + p.y, 0) / n];
      const high = Math.max(0, Math.min(1, (floor - cy - 60) / 420));
      paint.setColor(ground);
      canvas.drawOval(Skia.XYWHRect(cx - 84 + high * 40, floor - 4, 168 - high * 80, 14 - high * 6), paint);
      const mid = (i: number): [number, number] => {
        'worklet';
        const [a, b] = [list[i % n], list[(i + 1) % n]];
        return [(a.x + b.x) / 2, (a.y + b.y) / 2];
      };
      const path = Skia.PathBuilder.Make().moveTo(...mid(n - 1));
      for (let i = 0; i < n; i++) path.quadTo(list[i].x, list[i].y, ...mid(i));
      const shape = path.close().build();
      paint.setColor(body);
      canvas.drawPath(shape, paint);
      paint.setStyle(1);
      paint.setStrokeWidth(7);
      paint.setStrokeJoin(1);
      paint.setColor(edge);
      canvas.drawPath(shape, paint);
      paint.setStyle(0);
      // The face hangs between two opposite points, so it stretches with the body.
      const [right, down] = [[(list[0].x - cx) / HALF, (list[0].y - cy) / HALF], [(list[SIDE].x - cx) / HALF, (list[SIDE].y - cy) / HALF]];
      const put = (x: number, y: number): [number, number] => {
        'worklet';
        return [cx + right[0] * x + down[0] * y, cy + right[1] * x + down[1] * y];
      };
      const wide = f.i >= 0 ? 1.35 : 1;
      const wait = t % 3.1;
      const blink = f.i < 0 && wait < 0.14 ? 0.15 : 1;
      for (const side of [-1, 1]) {
        paint.setColor(cheek);
        canvas.drawCircle(...put(side * 44, 14), 10, paint);
        paint.setColor(face);
        const [x, y] = put(side * 26, -8);
        canvas.drawOval(Skia.XYWHRect(x - 6.5 * wide, y - 9 * wide * blink, 13 * wide, 18 * wide * blink), paint);
      }
      if (f.i >= 0) canvas.drawCircle(...put(0, 22), 9, paint);
      else {
        paint.setStyle(1);
        paint.setStrokeCap(1);
        paint.setStrokeWidth(5);
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(...put(-13, 16)).quadTo(...put(0, 30), ...put(13, 16)).build(), paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Jelly friend. Drag to stretch and throw it." hint="Stretch it, throw it" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
