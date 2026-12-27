/**
 * @title Ball Pit
 * @category Physics
 * @description Balls that pile up, push each other and scatter from your finger. Tap to drop one more.
 * @tags skia, physics, touch
 * @keep solving overlaps several times a frame, which is what lets them stack
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface BallPitProps {
  /** Balls at the start. @default 34 */
  count?: number;
  /** How much they bounce, 0 to 0.95. @default 0.5 */
  bounce?: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  c: number;
}

export function BallPit({ count = 34, bounce = 0.5 }: BallPitProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const balls = useSharedValue<Ball[]>([]);
  const finger = useSharedValue({ on: false, x: 0, y: 0 });
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (size.width === 0) return;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    let list = balls.value.map((b) => ({ ...b }));
    if (list.length === 0) list = Array.from({ length: count }, (_, i) => ({ x: 40 + ((i * 83) % Math.max(1, size.width - 80)), y: -40 - i * 34, vx: ((i * 37) % 60) - 30, vy: 0, r: 16 + ((i * 29) % 25), c: i }));
    const f = finger.value;
    for (const b of list) {
      b.vy += 1500 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (f.on) {
        const dx = b.x - f.x;
        const dy = b.y - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = b.r + 58;
        if (d < reach) {
          b.vx += (dx / d) * (reach - d) * 26;
          b.vy += (dy / d) * (reach - d) * 26;
        }
      }
    }
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const min = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const share = (b.r * b.r) / (a.r * a.r + b.r * b.r);
          a.x -= nx * (min - d) * share;
          a.y -= ny * (min - d) * share;
          b.x += nx * (min - d) * (1 - share);
          b.y += ny * (min - d) * (1 - share);
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (v < 0) {
            const hit = -(1 + (v < -60 ? bounce : 0)) * v;
            a.vx -= hit * nx * share;
            a.vy -= hit * ny * share;
            b.vx += hit * nx * (1 - share);
            b.vy += hit * ny * (1 - share);
          }
        }
        if (a.x < a.r) {
          a.x = a.r;
          a.vx = Math.abs(a.vx) * bounce;
        }
        if (a.x > size.width - a.r) {
          a.x = size.width - a.r;
          a.vx = -Math.abs(a.vx) * bounce;
        }
        if (a.y > size.height - a.r) {
          a.y = size.height - a.r;
          a.vy = Math.abs(a.vy) < 70 ? 0 : -Math.abs(a.vy) * bounce;
          a.vx *= 0.98;
        }
      }
    }
    balls.value = list;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      finger.value = { on: true, x: e.x, y: e.y };
      if (balls.value.length > 0 && balls.value.length < 70) balls.value = [...balls.value, { x: e.x, y: Math.min(e.y, 40), vx: 0, vy: 0, r: 16 + ((balls.value.length * 29) % 25), c: balls.value.length }];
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
  const inks = series.map((c) => ({ body: Skia.Color(c), low: Skia.Color(mix(c, '#000000', 0.18)), high: Skia.Color(mix(c, '#ffffff', 0.55)) }));
  const picture = useDerivedValue(() => {
    const list = balls.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      for (const b of list) {
        const ink = inks[b.c % inks.length];
        paint.setColor(ink.low);
        canvas.drawCircle(b.x, b.y, b.r, paint);
        paint.setColor(ink.body);
        canvas.drawCircle(b.x - b.r * 0.06, b.y - b.r * 0.08, b.r * 0.9, paint);
        paint.setColor(ink.high);
        canvas.drawCircle(b.x - b.r * 0.34, b.y - b.r * 0.38, b.r * 0.2, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Ball pit. Drag to push, tap to add one." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
