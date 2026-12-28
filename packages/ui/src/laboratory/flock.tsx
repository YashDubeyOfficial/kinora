/**
 * @title Flock
 * @category Physics
 * @description Birds that only watch their neighbours, and still move as one. They scatter from a finger.
 * @tags skia, simulation, touch
 * @keep the three rules: keep apart, match direction, stay close
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface FlockProps {
  /** @default 90 */
  count?: number;
  /** @default 1 */
  speed?: number;
}

interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function Flock({ count = 90, speed = 1 }: FlockProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const birds = useSharedValue<Bird[]>([]);
  const beat = useSharedValue(0);
  const finger = useSharedValue({ on: false, x: 0, y: 0 });
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    beat.value += dt;
    let list = birds.value;
    if (list.length !== count) {
      list = Array.from({ length: count }, (_, i) => {
        const a = i * 2.39996;
        const r = Math.sqrt(i / count) * w * 0.42;
        return { x: w / 2 + Math.cos(a) * r, y: h / 2 + Math.sin(a) * r, vx: 90 + Math.sin(i) * 40, vy: -50 + Math.cos(i * 1.3) * 40 };
      });
    }
    const f = finger.value;
    birds.value = list.map((b) => {
      let [ax, ay, mx, my, cx, cy, n] = [0, 0, 0, 0, 0, 0, 0];
      for (const o of list) {
        const dx = o.x - b.x;
        const dy = o.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 === 0 || d2 > 3600) continue;
        n++;
        mx += o.vx;
        my += o.vy;
        cx += dx;
        cy += dy;
        if (d2 < 484) {
          ax -= (dx / d2) * 2600;
          ay -= (dy / d2) * 2600;
        }
      }
      if (n > 0) {
        ax += (mx / n - b.vx) * 1.9 + (cx / n) * 2.2;
        ay += (my / n - b.vy) * 1.9 + (cy / n) * 2.2;
      }
      // Turn back well before the edge.
      ax += b.x < 50 ? 420 : b.x > w - 50 ? -420 : 0;
      ay += b.y < 90 ? 420 : b.y > h - 80 ? -420 : 0;
      if (f.on) {
        const dx = b.x - f.x;
        const dy = b.y - f.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 130) {
          ax += (dx / d) * (130 - d) * 26;
          ay += (dy / d) * (130 - d) * 26;
        }
      }
      let vx = b.vx + ax * dt;
      let vy = b.vy + ay * dt;
      const v = Math.hypot(vx, vy) || 1;
      const keep = Math.max(110, Math.min(f.on ? 330 : 210, v));
      vx = (vx / v) * keep;
      vy = (vy / v) * keep;
      return { x: b.x + vx * dt * speed, y: b.y + vy * dt * speed, vx, vy };
    });
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      finger.value = { on: true, x: e.x, y: e.y };
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { on: true, x: e.x, y: e.y };
    },
    onFinalize: () => {
      'worklet';
      finger.value = { on: false, x: 0, y: 0 };
    },
  });
  const [ink, accent] = [Skia.Color(theme['color-11']), Skia.Color(theme['accent-9'])];
  const picture = useDerivedValue(() => {
    const list = birds.value;
    const t = beat.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const plain = Skia.PathBuilder.Make();
      const marked = Skia.PathBuilder.Make();
      list.forEach((b, i) => {
        const a = Math.atan2(b.vy, b.vx);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const flap = 5.5 + 4 * Math.sin(t * 13 + i * 1.7);
        const path = i % 9 === 0 ? marked : plain;
        const put = (x: number, y: number): [number, number] => {
          'worklet';
          return [b.x + x * c - y * s, b.y + x * s + y * c];
        };
        path.moveTo(...put(10, 0)).lineTo(...put(-6, -flap)).lineTo(...put(-2, 0)).lineTo(...put(-6, flap)).close();
      });
      paint.setColor(ink);
      canvas.drawPath(plain.build(), paint);
      paint.setColor(accent);
      canvas.drawPath(marked.build(), paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Flock of birds. Touch to scatter them." hint="Touch to scatter them" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
