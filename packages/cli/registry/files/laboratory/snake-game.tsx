/**
 * @title Snake Game
 * @category Physics
 * @description The phone classic, steered with swipes. The body flows through corners instead of jumping between squares.
 * @tags skia, game, gesture
 * @keep turns queued up, so two quick swipes both count
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, useTheme, View } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

const N = 13;

export interface SnakeGameProps {
  /** Squares per second. @default 6 */
  speed?: number;
}

export function SnakeGame({ speed = 6 }: SnakeGameProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const rows = 17;
  const cell = Math.min((size.width - 24) / N, (size.height - 190) / rows);
  const body = useSharedValue<[number, number][]>([[6, 8], [5, 8], [4, 8], [3, 8]]);
  const food = useSharedValue<[number, number]>([10, 5]);
  const way = useSharedValue<[number, number]>([1, 0]);
  const turns = useSharedValue<[number, number][]>([]);
  const part = useSharedValue(0);
  const dead = useSharedValue(false);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (dead.value) return;
    part.value += ((timeSincePreviousFrame ?? 16) / 1000) * speed;
    if (part.value < 1) return;
    part.value = 0;
    let [dx, dy] = way.value;
    if (turns.value.length > 0) {
      const [t, ...rest] = turns.value;
      turns.value = rest;
      if (t[0] !== -dx || t[1] !== -dy) [dx, dy] = t;
      way.value = [dx, dy];
    }
    const [hx, hy] = body.value[0];
    const head: [number, number] = [(hx + dx + N) % N, (hy + dy + rows) % rows];
    if (body.value.slice(0, -1).some(([x, y]) => x === head[0] && y === head[1])) {
      dead.value = true;
      scheduleOnRN(setOver, true);
      return;
    }
    const ate = head[0] === food.value[0] && head[1] === food.value[1];
    const next = [head, ...body.value];
    if (!ate) next.pop();
    else {
      let spot: [number, number] = food.value;
      do spot = [Math.floor(Math.random() * N), Math.floor(Math.random() * rows)];
      while (next.some(([x, y]) => x === spot[0] && y === spot[1]));
      food.value = spot;
      scheduleOnRN(setScore, next.length - 4);
    }
    body.value = next;
  });
  const restart = () => {
    setScore(0);
    setOver(false);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      if (!dead.value) return;
      body.value = [[6, 8], [5, 8], [4, 8], [3, 8]];
      way.value = [1, 0];
      turns.value = [];
      dead.value = false;
      scheduleOnRN(restart);
    },
    onUpdate: (e) => {
      'worklet';
      if (Math.hypot(e.velocityX, e.velocityY) < 160) return;
      const turn: [number, number] = Math.abs(e.velocityX) > Math.abs(e.velocityY) ? [Math.sign(e.velocityX), 0] : [0, Math.sign(e.velocityY)];
      const before = turns.value[turns.value.length - 1] ?? way.value;
      if ((before[0] === turn[0] && before[1] === turn[1]) || (before[0] === -turn[0] && before[1] === -turn[1]) || turns.value.length > 1) return;
      turns.value = [...turns.value, turn];
    },
  });
  const [board, ink, headInk, fruit, eye] = [theme['color-3'], theme['accent-9'], theme['accent-10'], theme['chart-4'], theme['on-accent']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const p = part.value;
    const b = body.value;
    const [fx, fy] = food.value;
    const [dx, dy] = way.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const left = (size.width - cell * N) / 2;
      const top = (size.height - cell * rows) / 2 + 20;
      paint.setColor(board);
      for (let y = 0; y < rows; y++) for (let x = 0; x < N; x++) canvas.drawCircle(left + (x + 0.5) * cell, top + (y + 0.5) * cell, 2, paint);
      paint.setColor(fruit);
      canvas.drawCircle(left + (fx + 0.5) * cell, top + (fy + 0.5) * cell, cell * (0.34 + 0.05 * Math.sin(p * Math.PI)), paint);
      for (let i = b.length - 1; i >= 0; i--) {
        const [x, y] = b[i];
        const [px, py] = i === 0 ? [x - dx, y - dy] : [b[i][0], b[i][1]];
        const from = b[i + 1] ?? [px, py];
        const jump = Math.abs(x - from[0]) > 1 || Math.abs(y - from[1]) > 1;
        const cx = jump ? x : from[0] + (x - from[0]) * p;
        const cy = jump ? y : from[1] + (y - from[1]) * p;
        paint.setColor(i === 0 ? headInk : ink);
        const r = cell * (0.46 - (i / b.length) * 0.16);
        canvas.drawCircle(left + (cx + 0.5) * cell, top + (cy + 0.5) * cell, r, paint);
        if (!jump && i < b.length - 1) canvas.drawCircle(left + ((cx + from[0]) / 2 + 0.5) * cell, top + ((cy + from[1]) / 2 + 0.5) * cell, r * 0.96, paint);
        if (i === 0) {
          paint.setColor(eye);
          for (const s of [-1, 1]) canvas.drawCircle(left + (cx + 0.5 + dx * 0.14 - dy * 0.18 * s) * cell, top + (cy + 0.5 + dy * 0.14 + dx * 0.18 * s) * cell, cell * 0.075, paint);
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label={`Snake game. Score ${score}.`} background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
      <View pointerEvents="none" position="absolute" left={0} right={0} top={62} items="center">
        <Text fontFamily="heading" fontWeight="700" fontSize="8">{score}</Text>
        <Text fontSize="3" color="muted">{over ? 'Tap to play again' : 'Swipe to steer'}</Text>
      </View>
    </Stage>
  );
}
