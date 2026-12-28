/**
 * @title Air Hockey
 * @category Physics
 * @description First to five. Your side is the bottom half, and the other side is better than it looks.
 * @tags skia, game, physics
 * @keep giving the puck the speed of the mallet, so a hard swing is a hard shot
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, Text, useSeriesColors, useTheme, View } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface AirHockeyProps {
  /** How quick the other side is. @default 1 */
  skill?: number;
  /** @default 5 */
  goals?: number;
  onEnd?: (won: boolean) => void;
}

const [PUCK, MALLET] = [17, 30];

export function AirHockey({ skill = 1, goals = 5, onEnd }: AirHockeyProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const puck = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0, wait: 0.8 });
  const me = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0 });
  const them = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0 });
  const goal = useSharedValue({ x: 0, y: 0 });
  const ready = useSharedValue(false);
  const flash = useSharedValue(0);
  const over = Math.max(...score) >= goals;
  const point = (mine: boolean) => {
    const next: [number, number] = [score[0] + (mine ? 1 : 0), score[1] + (mine ? 0 : 1)];
    setScore(next);
    if (Math.max(...next) >= goals) onEnd?.(mine);
  };
  const box = { l: 14, r: size.width - 14, t: 20, b: size.height - 20 };
  const mouth = size.width * 0.2;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    if (!ready.value) {
      ready.value = true;
      puck.value = { x: w / 2, y: h * 0.58, vx: 0, vy: 0, wait: 0.8 };
      me.value = { x: w / 2, y: h * 0.8, vx: 0, vy: 0 };
      goal.value = { x: w / 2, y: h * 0.8 };
      them.value = { x: w / 2, y: h * 0.18, vx: 0, vy: 0 };
    }
    flash.value = Math.max(0, flash.value - 0.03);
    if (over) return;
    const steps = 4;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000 / steps;
    const p = { ...puck.value };
    const [a, b] = [{ ...me.value }, { ...them.value }];
    p.wait = Math.max(0, p.wait - dt * steps);
    // The other side guards its goal, and strikes when the puck is slow and close.
    const near = p.y < h * 0.48;
    const aim = near && p.vy > -260 && p.y > b.y - 6 ? { x: p.x, y: p.y - 4 } : { x: w / 2 + (p.x - w / 2) * 0.62, y: h * 0.13 + (near ? 0 : 20) };
    for (let s = 0; s < steps; s++) {
      const [ox, oy] = [a.x, a.y];
      a.x += (goal.value.x - a.x) * Math.min(1, dt * 34);
      a.y += (goal.value.y - a.y) * Math.min(1, dt * 34);
      [a.vx, a.vy] = [(a.x - ox) / dt, (a.y - oy) / dt];
      const [bx, by] = [b.x, b.y];
      const most = 420 * skill * dt;
      const [dx, dy] = [aim.x - b.x, Math.min(h / 2 - MALLET, aim.y) - b.y];
      const far = Math.hypot(dx, dy) || 1;
      b.x += (dx / far) * Math.min(most, far * dt * 11);
      b.y += (dy / far) * Math.min(most, far * dt * 11);
      [b.vx, b.vy] = [(b.x - bx) / dt, (b.y - by) / dt];
      if (p.wait > 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 0.22 * dt;
      p.vy *= 1 - 0.22 * dt;
      for (const m of [a, b]) {
        const [nx, ny] = [p.x - m.x, p.y - m.y];
        const d = Math.hypot(nx, ny) || 1;
        if (d >= PUCK + MALLET) continue;
        const [ux, uy] = [nx / d, ny / d];
        [p.x, p.y] = [m.x + ux * (PUCK + MALLET), m.y + uy * (PUCK + MALLET)];
        const hit = (p.vx - m.vx) * ux + (p.vy - m.vy) * uy;
        if (hit < 0) [p.vx, p.vy] = [p.vx - ux * hit * 1.8, p.vy - uy * hit * 1.8];
      }
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 1250) [p.vx, p.vy] = [(p.vx / speed) * 1250, (p.vy / speed) * 1250];
      if (p.x < box.l + PUCK || p.x > box.r - PUCK) {
        p.x = Math.max(box.l + PUCK, Math.min(box.r - PUCK, p.x));
        p.vx *= -0.92;
      }
      const open = Math.abs(p.x - w / 2) < mouth - PUCK * 0.6;
      if (!open && (p.y < box.t + PUCK || p.y > box.b - PUCK)) {
        p.y = Math.max(box.t + PUCK, Math.min(box.b - PUCK, p.y));
        p.vy *= -0.92;
      }
      if (p.y < -PUCK || p.y > h + PUCK) {
        const mine = p.y < 0;
        scheduleOnRN(point, mine);
        flash.value = 1;
        // Whoever let it in gets the next one.
        [p.x, p.y, p.vx, p.vy, p.wait] = [w / 2, h * (mine ? 0.4 : 0.6), 0, 0, 0.9];
      }
    }
    puck.value = p;
    me.value = a;
    them.value = b;
  });
  const again = () => setScore([0, 0]);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      if (over) scheduleOnRN(again);
      goal.value = { x: Math.max(box.l + MALLET, Math.min(box.r - MALLET, e.x)), y: Math.max(size.height / 2 + MALLET, Math.min(box.b - MALLET, e.y)) };
    },
    onUpdate: (e) => {
      'worklet';
      goal.value = { x: Math.max(box.l + MALLET, Math.min(box.r - MALLET, e.x)), y: Math.max(size.height / 2 + MALLET, Math.min(box.b - MALLET, e.y)) };
    },
  });
  const [line, wall, mine, mineIn, other, otherIn, disc, discIn] = [theme['color-5'], theme['color-9'], theme['accent-9'], mix(theme['accent-9'], '#ffffff', 0.35), series[1], mix(series[1], '#ffffff', 0.35), theme['color-12'], theme['color-10']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [p, a, b, f] = [puck.value, me.value, them.value, flash.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      const [l, r, t, bt] = [14, w - 14, 20, h - 20];
      paint.setStyle(1);
      paint.setColor(line);
      paint.setStrokeWidth(4);
      canvas.drawLine(l, h / 2, r, h / 2, paint);
      canvas.drawCircle(w / 2, h / 2, w * 0.16, paint);
      canvas.drawCircle(w / 2, t, mouth, paint);
      canvas.drawCircle(w / 2, bt, mouth, paint);
      paint.setColor(wall);
      paint.setStrokeWidth(8);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      for (const [y, way] of [[t, 1], [bt, -1]]) {
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(w / 2 - mouth, y).lineTo(l + 26, y).quadTo(l, y, l, y + 26 * way).lineTo(l, h / 2).build(), paint);
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(w / 2 + mouth, y).lineTo(r - 26, y).quadTo(r, y, r, y + 26 * way).lineTo(r, h / 2).build(), paint);
      }
      paint.setStyle(0);
      for (const [m, out, inner] of [[b, other, otherIn], [a, mine, mineIn]] as const) {
        paint.setColor(out);
        canvas.drawCircle(m.x, m.y, MALLET, paint);
        paint.setColor(inner);
        canvas.drawCircle(m.x, m.y, MALLET * 0.52, paint);
      }
      paint.setColor(disc);
      canvas.drawCircle(p.x, p.y, PUCK * (p.wait > 0 ? 1 - Math.max(0, p.wait - 0.6) * 2.5 : 1), paint);
      paint.setColor(discIn);
      canvas.drawCircle(p.x, p.y, PUCK * 0.55 * (p.wait > 0 ? 1 - Math.max(0, p.wait - 0.6) * 2.5 : 1), paint);
      if (f > 0) {
        paint.setColor(mine);
        paint.setAlphaf(f * 0.16);
        canvas.drawRect(Skia.XYWHRect(0, 0, w, h), paint);
        paint.setAlphaf(1);
      }
    });
  });
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={pan} label={`Air hockey. You ${score[0]}, them ${score[1]}. Drag to move.`} background={theme.background}>
        {size.width > 0 ? <PictureFill picture={picture} /> : null}
      </Stage>
      <View pointerEvents="none" position="absolute" right={34} top="50%" mt={-66} h={132} justify="space-between" items="flex-end">
        <Text fontFamily="heading" fontWeight="700" fontSize="9" color={series[1]}>{score[1]}</Text>
        <Text fontFamily="heading" fontWeight="700" fontSize="9" color="accent-9">{score[0]}</Text>
      </View>
      {over ? <View pointerEvents="none" position="absolute" left={0} right={0} top="50%" mt={-34} items="center"><View px="5" py="3" rounded="full" bg="color-12" items="center"><Text fontWeight="600" color="background">{score[0] > score[1] ? 'You win. Touch to play again' : 'Not this time. Touch to try again'}</Text></View></View> : null}
    </View>
  );
}
