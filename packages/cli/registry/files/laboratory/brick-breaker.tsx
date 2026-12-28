/**
 * @title Brick Breaker
 * @category Physics
 * @description Slide the paddle and keep the ball up. Where it lands on the paddle decides where it goes.
 * @tags skia, game, gesture
 * @keep moving the ball in small steps, so it never jumps through a brick
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, useSeriesColors, useTheme, View } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface BrickBreakerProps {
  /** @default 1 */
  speed?: number;
  /** Rows of bricks. @default 5 */
  rows?: number;
}

const COLS = 6;
const R = 9;
const PADDLE = 92;

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  c: number;
}

export function BrickBreaker({ speed = 1, rows = 5 }: BrickBreakerProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const [left, setLeft] = useState(COLS * rows);
  const [note, setNote] = useState('Drag to move the paddle');
  const bricks = useSharedValue<boolean[]>([]);
  const ball = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0 });
  const paddle = useSharedValue(0.5);
  const live = useSharedValue(false);
  const bits = useSharedValue<Bit[]>([]);
  const trail = useSharedValue<number[][]>([]);
  const [w, floor, top] = [size.width, size.height - 110, 130];
  const bw = (w - 32) / COLS;
  const bh = 26;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (w === 0) return;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    if (bricks.value.length !== COLS * rows) bricks.value = Array(COLS * rows).fill(true);
    bits.value = bits.value.map((b) => ({ ...b, x: b.x + b.vx * dt, y: b.y + b.vy * dt, vy: b.vy + 900 * dt, life: b.life - dt * 1.6 })).filter((b) => b.life > 0);
    const px = Math.max(PADDLE / 2 + 8, Math.min(w - PADDLE / 2 - 8, paddle.value * w));
    if (!live.value) {
      ball.value = { x: px, y: floor - R - 8, vx: 0, vy: 0 };
      trail.value = [];
      return;
    }
    let { x, y, vx, vy } = ball.value;
    const steps = Math.ceil((Math.hypot(vx, vy) * dt * speed) / 6);
    for (let s = 0; s < steps; s++) {
      x += (vx * dt * speed) / steps;
      y += (vy * dt * speed) / steps;
      if (x < R || x > w - R) {
        vx = x < R ? Math.abs(vx) : -Math.abs(vx);
        x = Math.max(R, Math.min(w - R, x));
      }
      if (y < 60) vy = Math.abs(vy);
      if (vy > 0 && y > floor - R - 7 && y < floor + 8 && Math.abs(x - px) < PADDLE / 2 + R) {
        const lean = ((x - px) / (PADDLE / 2)) * 1.05;
        const v = Math.min(620, Math.hypot(vx, vy) * 1.02);
        vx = Math.sin(lean) * v;
        vy = -Math.cos(lean) * v;
      }
      const col = Math.floor((x - 16) / bw);
      for (const side of [-1, 1]) {
        const row = Math.floor((y + side * R - top) / bh);
        const i = row * COLS + col;
        if (row < 0 || row >= rows || col < 0 || col >= COLS || !bricks.value[i]) continue;
        bricks.value = bricks.value.map((on, k) => on && k !== i);
        vy = side < 0 ? Math.abs(vy) : -Math.abs(vy);
        bits.value = [...bits.value.slice(-40), ...Array.from({ length: 9 }, (_, k) => ({ x: 16 + (col + (k % 3) / 3 + 0.16) * bw, y: top + (row + 0.5) * bh, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 240, life: 1, c: row }))];
        const rest = bricks.value.filter(Boolean).length;
        scheduleOnRN(setLeft, rest);
        if (rest === 0) {
          live.value = false;
          bricks.value = Array(COLS * rows).fill(true);
          scheduleOnRN(setNote, 'All clear. Tap for another');
          return;
        }
        break;
      }
      if (y > size.height + 30) {
        live.value = false;
        scheduleOnRN(setNote, 'Missed it. Tap to serve');
        return;
      }
    }
    ball.value = { x, y, vx, vy };
    trail.value = [...trail.value.slice(-9), [x, y]];
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      if (live.value) return;
      live.value = true;
      ball.value = { ...ball.value, vx: 150, vy: -370 };
      scheduleOnRN(setNote, '');
      scheduleOnRN(setLeft, bricks.value.filter(Boolean).length);
    },
    onUpdate: (e) => {
      'worklet';
      if (w > 0) paddle.value = Math.max(0, Math.min(1, paddle.value + (e.changeX * 1.15) / w));
    },
  });
  const inks = series.map((c) => Skia.Color(c));
  const [ink, bar] = [Skia.Color(theme.color), Skia.Color(theme['accent-9'])];
  const picture = useDerivedValue(() => {
    const [b, tail, chips, wall] = [ball.value, trail.value, bits.value, bricks.value];
    const px = Math.max(PADDLE / 2 + 8, Math.min(w - PADDLE / 2 - 8, paddle.value * w));
    return paintPicture((canvas, paint) => {
      'worklet';
      wall.forEach((on, i) => {
        if (!on) return;
        const [col, row] = [i % COLS, Math.floor(i / COLS)];
        paint.setColor(inks[row % inks.length]);
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(16 + col * bw + 2.5, top + row * bh + 2.5, bw - 5, bh - 5), 7, 7), paint);
      });
      for (const c of chips) {
        paint.setColor(inks[c.c % inks.length]);
        paint.setAlphaf(c.life);
        canvas.drawCircle(c.x, c.y, 2 + c.life * 4, paint);
      }
      paint.setColor(ink);
      tail.forEach(([x, y], i) => {
        paint.setAlphaf((i / tail.length) * 0.22);
        canvas.drawCircle(x, y, R * (0.3 + (i / tail.length) * 0.7), paint);
      });
      paint.setAlphaf(1);
      canvas.drawCircle(b.x, b.y, R, paint);
      paint.setColor(bar);
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(px - PADDLE / 2, floor - 7, PADDLE, 14), 7, 7), paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label={`Brick breaker. ${left} bricks left.`} background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
      <View pointerEvents="none" position="absolute" left={0} right={0} top={62} items="center">
        <Text fontFamily="heading" fontWeight="700" fontSize="8">{left}</Text>
      </View>
      <View pointerEvents="none" position="absolute" left={0} right={0} top="58%" items="center"><Text color="muted">{note}</Text></View>
    </Stage>
  );
}
