/**
 * @title Pulse Line
 * @category Drawing
 * @description A heartbeat drawn across the screen. Drag up to run, drag down to rest.
 * @tags skia, health, gesture
 * @keep the gap ahead of the pen, which is how the old monitors did it
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface PulseLineProps {
  /** Beats a minute at the start. @default 72 */
  bpm?: number;
  onChange?: (bpm: number) => void;
}

const bump = (t: number, at: number, wide: number, tall: number) => {
  'worklet';
  return tall * Math.exp(-(((t - at) / wide) ** 2));
};
/** One beat, with `t` running from 0 to 1. */
const beat = (t: number) => {
  'worklet';
  return bump(t, 0.2, 0.035, 0.13) - bump(t, 0.305, 0.012, 0.16) + bump(t, 0.335, 0.014, 1) - bump(t, 0.368, 0.014, 0.3) + bump(t, 0.56, 0.055, 0.24);
};
const POINTS = 240;

export function PulseLine({ bpm = 72, onChange }: PulseLineProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const [shown, setShown] = useState(bpm);
  const rate = useSharedValue(bpm);
  const pen = useSharedValue(0);
  const phase = useSharedValue(0);
  const line = useSharedValue<number[]>(Array.from({ length: POINTS }, (_, i) => beat(((i / POINTS) * 3.4) % 1)));
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (reduced) return;
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    // The pen crosses in about three seconds, however fast the heart goes.
    const to = pen.value + (dt / 2.9) * POINTS;
    const next = [...line.value];
    const count = Math.floor(to) - Math.floor(pen.value);
    for (let i = 1; i <= count; i++) {
      phase.value = (phase.value + (rate.value / 60) * (2.9 / POINTS)) % 1;
      next[(Math.floor(pen.value) + i) % POINTS] = beat(phase.value);
    }
    pen.value = to % POINTS;
    line.value = next;
  });
  const tell = (n: number) => {
    setShown(n);
    onChange?.(n);
  };
  useAnimatedReaction(() => Math.round(rate.value), (now, was) => {
    if (was !== null && now !== was) scheduleOnRN(tell, now);
  });
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      rate.value = Math.max(40, Math.min(190, rate.value - e.changeY * 0.35));
    },
  });
  const [ink, grid, core] = [theme['accent-9'], theme['color-3'], theme['accent-11']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [list, at] = [line.value, Math.floor(pen.value)];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      const [mid, tall] = [h * 0.56, h * 0.2];
      paint.setColor(grid);
      paint.setStrokeWidth(1);
      for (let x = (w % 26) / 2; x < w; x += 26) canvas.drawLine(x, mid - 26 * 7, x, mid + 26 * 5, paint);
      for (let y = mid - 26 * 7; y <= mid + 26 * 5; y += 26) canvas.drawLine(0, y, w, y, paint);
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      paint.setColor(ink);
      const place = (i: number): [number, number] => {
        'worklet';
        return [(i / (POINTS - 1)) * w, mid - list[i] * tall];
      };
      // Drawn in short runs, older ones fainter.
      const run = 8;
      for (let age = POINTS - 14; age > 0; age -= run) {
        const path = Skia.PathBuilder.Make();
        let open = false;
        for (let k = 0; k <= run; k++) {
          const i = (at - age + k + POINTS * 2) % POINTS;
          if (age - k < 0) break;
          if (!open || i === 0) path.moveTo(...place(i));
          else path.lineTo(...place(i));
          open = true;
        }
        const shape = path.build();
        const fresh = 1 - age / POINTS;
        paint.setAlphaf(0.14 * fresh);
        paint.setStrokeWidth(13);
        canvas.drawPath(shape, paint);
        paint.setAlphaf(0.12 + 0.88 * fresh * fresh);
        paint.setStrokeWidth(4);
        canvas.drawPath(shape, paint);
      }
      paint.setStyle(0);
      paint.setAlphaf(1);
      paint.setColor(core);
      canvas.drawCircle(...place(at), 7, paint);
    });
  });
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={pan} label={`Pulse of ${shown} beats a minute. Drag up or down to change it.`} hint="Drag up to run, down to rest" background={theme.background}>
        {size.width > 0 ? <PictureFill picture={picture} /> : null}
      </Stage>
      <YStack pointerEvents="none" position="absolute" top="15%" left={0} right={0} items="center">
        <XStack items="center" gap="3"><Icon name="heart" size={30} filled color="accent-9" /><Text fontFamily="heading" fontWeight="700" fontSize="11" fontVariant={['tabular-nums']}>{shown}</Text></XStack>
        <Text color="muted">{shown < 60 ? 'Asleep, more or less' : shown < 100 ? 'Taking it easy' : shown < 140 ? 'Warmed up' : 'Running for the bus'}</Text>
      </YStack>
    </View>
  );
}
