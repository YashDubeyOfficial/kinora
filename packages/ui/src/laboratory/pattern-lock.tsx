/**
 * @title Pattern Lock
 * @category Interface
 * @description Join the dots to get in. The line hangs from your finger, and a wrong shape shakes itself off.
 * @tags skia, gesture, security
 * @keep picking up a dot you pass over, even when you did not stop on it
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Half } from '../components/panes';
import { spring, Text, useSeriesColors, useTheme, View, YStack } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface PatternLockProps {
  /** Dots in order, counted from 0 at the top left. @default [0, 3, 6, 7, 8] */
  pattern?: number[];
  onUnlock?: () => void;
}

export function PatternLock({ pattern = [0, 3, 6, 7, 8], onUnlock }: PatternLockProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const path = useSharedValue<number[]>([]);
  const tip = useSharedValue<[number, number] | null>(null);
  const [state, setState] = useState<'idle' | 'right' | 'wrong'>('idle');
  const mood = useSharedValue(0);
  const shake = useSharedValue(0);
  const fade = useSharedValue(1);
  const pops = useSharedValue<number[]>(Array(9).fill(0));
  const gap = Math.min(size.width * 0.28, size.height * 0.19, 116);
  const at = (i: number): [number, number] => {
    'worklet';
    return [size.width / 2 + ((i % 3) - 1) * gap, size.height * 0.55 + (Math.floor(i / 3) - 1) * gap];
  };
  const finish = (ok: boolean) => {
    setState(ok ? 'right' : 'wrong');
    if (ok) onUnlock?.();
  };
  const reach = (x: number, y: number) => {
    'worklet';
    for (let i = 0; i < 9; i++) {
      const [px, py] = at(i);
      if (path.value.includes(i) || Math.hypot(px - x, py - y) > gap * 0.34) continue;
      const last = path.value[path.value.length - 1];
      const next = [...path.value];
      // Going from one side to the other also takes the dot between.
      if (last !== undefined) {
        const [r, c] = [Math.floor(last / 3) + Math.floor(i / 3), (last % 3) + (i % 3)];
        const between = (r / 2) * 3 + c / 2;
        if (r % 2 === 0 && c % 2 === 0 && !next.includes(between)) next.push(between);
      }
      path.value = [...next, i];
      return;
    }
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      path.value = [];
      fade.value = 1;
      mood.value = 0;
      scheduleOnRN(setState, 'idle');
      reach(e.x, e.y);
      tip.value = [e.x, e.y];
    },
    onUpdate: (e) => {
      'worklet';
      tip.value = [e.x, e.y];
      reach(e.x, e.y);
    },
    onFinalize: () => {
      'worklet';
      tip.value = null;
      if (path.value.length < 2) {
        path.value = [];
        return;
      }
      const ok = path.value.length === pattern.length && path.value.every((p, i) => p === pattern[i]);
      mood.value = ok ? 1 : -1;
      scheduleOnRN(finish, ok);
      if (!ok) shake.value = withSequence(withTiming(11, { duration: 60 }), withTiming(-9, { duration: 70 }), withTiming(6, { duration: 70 }), withSpring(0, spring('quick')));
      fade.value = withDelay(ok ? 1300 : 500, withTiming(0, { duration: 300 }, (done) => {
        'worklet';
        if (done) path.value = [];
      }));
    },
  });
  const swell = useDerivedValue(() => {
    const on = path.value;
    pops.value = pops.value.map((p, i) => p + ((on.includes(i) ? 1 : 0) - p) * 0.24);
    return tip.value;
  });
  const [ink, right, wrong, rest, halo] = [theme['accent-9'], series[1], '#e5484d', theme['color-8'], theme['color-3']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [list, end, m, f, dots] = [path.value, swell.value, mood.value, fade.value, pops.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const color = m > 0 ? right : m < 0 ? wrong : ink;
      canvas.translate(shake.value, 0);
      for (let i = 0; i < 9; i++) {
        paint.setColor(halo);
        canvas.drawCircle(...at(i), gap * (0.27 + (list.includes(i) ? 0.07 * f : 0)), paint);
      }
      if (list.length) {
        paint.setStyle(1);
        paint.setStrokeCap(1);
        paint.setStrokeJoin(1);
        paint.setStrokeWidth(9);
        paint.setColor(color);
        paint.setAlphaf(f);
        const line = Skia.PathBuilder.Make().moveTo(...at(list[0]));
        for (let i = 1; i < list.length; i++) line.lineTo(...at(list[i]));
        if (end) line.lineTo(...end);
        canvas.drawPath(line.build(), paint);
        paint.setStyle(0);
      }
      for (let i = 0; i < 9; i++) {
        const on = list.includes(i);
        paint.setColor(on ? color : rest);
        paint.setAlphaf(on ? Math.max(0.35, f) : 1);
        canvas.drawCircle(...at(i), 7 + dots[i] * 7, paint);
      }
    });
  });
  return (
    <Half>
      <View flex={1}>
        <Stage onLayout={onLayout} gesture={pan} label="Pattern lock. Drag through the dots." background={theme.background}>
          {size.width > 0 ? <PictureFill picture={picture} /> : null}
        </Stage>
        <YStack pointerEvents="none" position="absolute" top="15%" left={0} right={0} items="center" gap="1">
          <Text fontFamily="heading" fontWeight="700" fontSize="8">{state === 'right' ? 'Welcome in' : state === 'wrong' ? 'Not that one' : 'Draw your pattern'}</Text>
          <Text color="muted">{state === 'right' ? 'It was the letter L' : 'Hint: down, then along'}</Text>
        </YStack>
      </View>
    </Half>
  );
}
