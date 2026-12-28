/**
 * @title Stack Tower
 * @category Physics
 * @description Tap to drop each slab. Whatever hangs over the edge is cut off, so the tower only gets thinner.
 * @tags skia, game, touch
 * @keep the small kindness of snapping when a drop is almost perfect
 */
import { useState } from 'react';
import { Skia, type SkCanvas, type SkPaint } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, Text, useSeriesColors, useTheme, View, YStack } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface StackTowerProps {
  /** @default 1 */
  speed?: number;
  onEnd?: (floors: number) => void;
}

interface Slab {
  x: number;
  z: number;
  w: number;
  d: number;
  level: number;
}

const BASE = 4;
const TALL = 0.62;
const start = (): Slab[] => {
  'worklet';
  return [{ x: 0, z: 0, w: BASE, d: BASE, level: 0 }];
};

export function StackTower({ speed = 1, onEnd }: StackTowerProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const tower = useSharedValue<Slab[]>(start());
  const scraps = useSharedValue<(Slab & { fall: number; age: number; way: number; along: number })[]>([]);
  const swing = useSharedValue(-1.2);
  const lift = useSharedValue(0);
  const ended = useSharedValue(false);
  const flash = useSharedValue(0);
  const unit = Math.min(size.width / 9.8, size.height / 14);
  const report = (floors: number, done: boolean) => {
    setScore(floors);
    setOver(done);
    if (done) onEnd?.(floors);
  };
  const place = (top: Slab, t: number): Slab => {
    'worklet';
    // Every other slab comes in from the other side.
    const off = Math.sin(t) * 4.6;
    return top.level % 2 ? { ...top, z: top.z + off, level: top.level + 1 } : { ...top, x: top.x + off, level: top.level + 1 };
  };
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    const floors = tower.value.length - 1;
    if (!ended.value) swing.value += dt * (1.5 + Math.min(1.5, floors * 0.05)) * speed;
    lift.value += (Math.max(0, floors - 3) - lift.value) * Math.min(1, dt * 5);
    flash.value = Math.max(0, flash.value - dt * 2.4);
    if (scraps.value.length) scraps.value = scraps.value.map((s) => ({ ...s, age: s.age + dt, fall: s.fall + s.age * 26 * dt })).filter((s) => s.fall < 26);
  });
  const tap = useTapGesture({
    maxDuration: 600,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (ended.value) {
        tower.value = start();
        scraps.value = [];
        swing.value = -1.2;
        ended.value = false;
        scheduleOnRN(report, 0, false);
        return;
      }
      const top = tower.value[tower.value.length - 1];
      const now = place(top, swing.value);
      const alongX = top.level % 2 === 0;
      const off = alongX ? now.x - top.x : now.z - top.z;
      const long = alongX ? top.w : top.d;
      swing.value = -1.2 - Math.floor(Math.random() * 2) * Math.PI;
      if (Math.abs(off) >= long) {
        scraps.value = [...scraps.value, { ...now, fall: 0, age: 0, way: Math.sign(off), along: alongX ? 0 : 1 }];
        ended.value = true;
        scheduleOnRN(report, tower.value.length - 1, true);
        return;
      }
      if (Math.abs(off) < 0.16) {
        tower.value = [...tower.value, { ...top, level: top.level + 1 }];
        flash.value = 1;
      } else {
        const keep = long - Math.abs(off);
        const mid = (alongX ? top.x : top.z) + off / 2;
        const cut = (alongX ? top.x : top.z) + off / 2 + (Math.sign(off) * long) / 2;
        const kept: Slab = alongX ? { ...now, x: mid, w: keep } : { ...now, z: mid, d: keep };
        const piece: Slab = alongX ? { ...now, x: cut, w: Math.abs(off) } : { ...now, z: cut, d: Math.abs(off) };
        tower.value = [...tower.value, kept];
        scraps.value = [...scraps.value, { ...piece, fall: 0, age: 0, way: Math.sign(off), along: alongX ? 0 : 1 }];
      }
      scheduleOnRN(report, tower.value.length - 1, false);
    },
  });
  const tones = Array.from({ length: 40 }, (_, i) => {
    const k = i / 5;
    const c = mix(series[Math.floor(k) % series.length], series[(Math.floor(k) + 1) % series.length], k % 1);
    return [mix(c, '#ffffff', 0.28), c, mix(c, '#000000', 0.2)].map((t) => Skia.Color(t));
  });
  const white = Skia.Color('#ffffff');
  const picture = useDerivedValue(() => {
    const [list, bits, up, t, done, glow] = [tower.value, scraps.value, lift.value, swing.value, ended.value, flash.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy] = [size.width / 2, size.height * 0.66];
      const slab = (c: SkCanvas, p: SkPaint, s: Slab, drop: number, deep: number) => {
        'worklet';
        const at = (x: number, y: number, z: number): [number, number] => {
          'worklet';
          return [cx + (x - z) * unit * 0.8, cy + (x + z) * unit * 0.42 - (y - up * TALL) * unit];
        };
        const y = s.level * TALL - drop;
        const [l, r, b, f] = [s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2];
        const faces: [number, [number, number][]][] = [
          [1, [at(l, y, f), at(r, y, f), at(r, y - deep, f), at(l, y - deep, f)]],
          [2, [at(r, y, f), at(r, y, b), at(r, y - deep, b), at(r, y - deep, f)]],
          [0, [at(l, y, b), at(r, y, b), at(r, y, f), at(l, y, f)]],
        ];
        for (const [tone, q] of faces) {
          p.setColor(tones[s.level % tones.length][tone]);
          c.drawPath(Skia.PathBuilder.Make().moveTo(...q[0]).lineTo(...q[1]).lineTo(...q[2]).lineTo(...q[3]).close().build(), p);
        }
        return faces[2][1];
      };
      // Scraps that fell backward are hidden by the tower, the rest pass in front of it.
      for (const s of bits) if (s.way < 0) slab(canvas, paint, { ...s, x: s.x + (s.along ? 0 : s.way * s.age * 1.6), z: s.z + (s.along ? s.way * s.age * 1.6 : 0) }, s.fall, TALL);
      let face: [number, number][] = [];
      list.slice(-16).forEach((s) => {
        face = slab(canvas, paint, s, 0, s.level === 0 ? 14 : TALL);
      });
      if (glow > 0 && face.length) {
        paint.setColor(white);
        paint.setAlphaf(glow * 0.75);
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(...face[0]).lineTo(...face[1]).lineTo(...face[2]).lineTo(...face[3]).close().build(), paint);
        paint.setAlphaf(1);
      }
      for (const s of bits) if (s.way > 0) slab(canvas, paint, { ...s, x: s.x + (s.along ? 0 : s.way * s.age * 1.6), z: s.z + (s.along ? s.way * s.age * 1.6 : 0) }, s.fall, TALL);
      if (!done) slab(canvas, paint, place(list[list.length - 1], t), 0, TALL);
    });
  });
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={tap} label={over ? `The tower stands at ${score}. Tap to start again.` : `Tower with ${score} floors. Tap to drop the next.`} background={theme['color-2']}>
        {size.width > 0 ? <PictureFill picture={picture} /> : null}
      </Stage>
      <YStack pointerEvents="none" position="absolute" top="11%" left={0} right={0} items="center">
        <Text fontFamily="heading" fontWeight="700" fontSize="11" fontVariant={['tabular-nums']}>{score}</Text>
        <Text color="muted">{over ? 'Tap to build another' : 'Tap to drop'}</Text>
      </YStack>
    </View>
  );
}
