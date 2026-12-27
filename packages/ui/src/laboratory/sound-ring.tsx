/**
 * @title Sound Ring
 * @category Drawing
 * @description A ring of bars that dances to a made-up beat. Hold it to turn the volume up. Pass real levels when you have them.
 * @tags skia, music, touch
 * @keep the low notes at the bottom and the same bars mirrored on both sides
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, spring, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface SoundRingProps {
  /** Levels from 0 to 1, lowest note first. Leave it out for a made-up beat. */
  levels?: SharedValue<number[]>;
  /** Bars on each side. @default 40 */
  bars?: number;
}

export function SoundRing({ levels, bars = 40 }: SoundRingProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const loud = useSharedValue(0.55);
  const inks = Array.from({ length: bars }, (_, i) => Skia.Color(mix(series[0], series[2], i / bars)));
  const [core, halo] = [Skia.Color(theme['accent-9']), Skia.Color(theme['accent-4'])];
  const hold = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      loud.value = withSpring(1, spring('bouncy'));
    },
    onFinalize: () => {
      'worklet';
      loud.value = withSpring(0.55, spring('medium'));
    },
  });
  const picture = useDerivedValue(() => {
    const [t, volume] = [time.value, loud.value];
    const given = levels?.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy] = [size.width / 2, size.height / 2];
      const r = Math.min(size.width, size.height) * 0.23;
      const kick = Math.exp(-((t * 2) % 1) * 5);
      const snare = Math.exp(-((t * 2 + 0.5) % 1) * 7);
      paint.setColor(halo);
      canvas.drawCircle(cx, cy, r * (0.86 + kick * 0.12 * volume), paint);
      paint.setColor(core);
      canvas.drawCircle(cx, cy, r * (0.52 + kick * 0.16 * volume), paint);
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(Math.max(2, ((Math.PI * r) / bars) * 0.55));
      for (let i = 0; i < bars; i++) {
        const f = i / bars;
        const beat = Math.exp(-f * 6) * kick + Math.exp(-((f - 0.45) ** 2) * 30) * snare * 0.8;
        const hum = Math.abs(Math.sin(t * (2.1 + (i % 7) * 0.6) + i * 1.7)) * 0.34 * (1 - f * 0.4);
        const level = given ? (given[Math.floor(f * given.length)] ?? 0) : Math.min(1, beat + hum);
        const reach = r + 6 + level * volume * r * 0.95;
        const a = Math.PI / 2 - ((i + 0.5) / bars) * Math.PI;
        paint.setColor(inks[i]);
        for (const side of [-1, 1]) canvas.drawLine(cx + Math.cos(a) * r * side, cy + Math.sin(a) * r, cx + Math.cos(a) * reach * side, cy + Math.sin(a) * reach, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={hold} label="Ring of sound bars. Hold for more volume." hint="Hold to turn it up" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
