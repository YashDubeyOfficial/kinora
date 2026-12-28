/**
 * @title Harp Strings
 * @category Physics
 * @description Sweep across the strings. Each one catches your finger, slips off and rings.
 * @tags skia, physics, gesture
 * @keep letting go of the string only once it is stretched far enough
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface HarpStringsProps {
  /** @default 11 */
  strings?: number;
  /** Runs when a string is let go, lowest string first. Play your own sound here. */
  onPluck?: (index: number) => void;
}

const GIVE = 26;

export function HarpStrings({ strings = 11, onPluck }: HarpStringsProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  // For each string: when it was let go, how far it was pulled and where.
  const rung = useSharedValue<Record<number, [at: number, pull: number, spot: number]>>({});
  const held = useSharedValue(-1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const gap = size.width / (strings + 1);
  const free = (pull: number) => {
    'worklet';
    if (held.value < 0) return;
    rung.value = { ...rung.value, [held.value]: [time.value, pull, y.value / size.height] };
    if (onPluck) scheduleOnRN(onPluck, held.value);
    held.value = -1;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
    },
    onUpdate: (e) => {
      'worklet';
      const from = x.value;
      x.value = e.x;
      y.value = e.y;
      if (held.value >= 0) {
        const pull = e.x - (held.value + 1) * gap;
        if (Math.abs(pull) > Math.min(GIVE, gap * 0.8)) free(Math.sign(pull) * GIVE);
      }
      // A fast finger can pass several strings between two events.
      const [lo, hi] = [Math.min(from, e.x), Math.max(from, e.x)];
      for (let i = 0; i < strings; i++) {
        const at = (i + 1) * gap;
        if (at <= lo || at > hi) continue;
        free(Math.sign(e.x - from) * GIVE * 0.8);
        held.value = i;
      }
    },
    onFinalize: () => {
      'worklet';
      if (held.value >= 0) free(x.value - (held.value + 1) * gap);
    },
  });
  const inks = Array.from({ length: strings }, (_, i) => Skia.Color(mix(theme['accent-10'], theme['accent-6'], i / Math.max(1, strings - 1))));
  const wood = Skia.Color(theme['color-6']);
  const picture = useDerivedValue(() => {
    const [now, hold, fx, fy, all] = [time.value, held.value, x.value, y.value, rung.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { height: h } = size;
      for (let i = 0; i < strings; i++) {
        const at = (i + 1) * gap;
        // Shorter strings to the right, like a harp.
        const top = h * (0.16 + (i / strings) * 0.18);
        const end = h * 0.84;
        const thick = 5 - (i / strings) * 3.2;
        paint.setColor(inks[i]);
        paint.setStyle(1);
        paint.setStrokeWidth(thick);
        const b = Skia.PathBuilder.Make().moveTo(at, top);
        if (hold === i && fy > top && fy < end) b.lineTo(fx, fy).lineTo(at, end);
        else if (all[i]) {
          const [when, pull, spot] = all[i];
          const age = now - when;
          const swing = pull * Math.exp(-age * 1.5);
          const beat = Math.cos(age * (46 + i * 7));
          const second = Math.cos(age * (92 + i * 14)) * (0.5 - spot) * 0.8;
          for (let s = 1; s <= 24; s++) {
            const u = s / 24;
            b.lineTo(at + swing * (Math.sin(u * Math.PI) * beat + Math.sin(u * Math.PI * 2) * second), top + (end - top) * u);
          }
          // A soft blur where the string has just been.
          paint.setAlphaf(0.16);
          paint.setStrokeWidth(thick + Math.abs(swing) * 0.9);
          canvas.drawLine(at, top + (end - top) * 0.3, at, top + (end - top) * 0.7, paint);
          paint.setAlphaf(1);
          paint.setStrokeWidth(thick);
        } else b.lineTo(at, end);
        canvas.drawPath(b.build(), paint);
        paint.setStyle(0);
        paint.setColor(wood);
        canvas.drawCircle(at, top, 6.5, paint);
        canvas.drawCircle(at, end, 6.5, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Harp. Sweep across to play." hint="Sweep across the strings" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
