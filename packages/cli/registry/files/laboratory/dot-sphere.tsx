/**
 * @title Dot Sphere
 * @category Space
 * @description Points spread evenly over a ball with the golden angle. Spin it, or tap to send a wave across.
 * @tags skia, 3d, gesture
 * @keep the golden angle spacing, and far dots drawn smaller and paler
 */
import { Skia } from '@shopify/react-native-skia';
import { useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { ease, useTheme } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useSeconds, useStage } from './kit';

export interface DotSphereProps {
  /** Number of dots. @default 620 */
  count?: number;
  /** Dot size. @default 3.4 */
  dot?: number;
}

export function DotSphere({ count = 620, dot = 3.4 }: DotSphereProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(0.25);
  const { yaw, pitch, pan } = useOrbit(0, 0.35);
  const wave = useSharedValue(1);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      wave.value = 0;
      wave.value = withTiming(1, { duration: 1700, easing: ease.standard });
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const [front, back] = [Skia.Color(theme['accent-9']), Skia.Color(theme['chart-3'])];
  const picture = useDerivedValue(() => {
    const spin = yaw.value + time.value;
    const tip = pitch.value;
    const w = wave.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const r = Math.min(size.width, size.height) * 0.37;
      for (let i = 0; i < count; i++) {
        const y = 1 - (2 * (i + 0.5)) / count;
        const ring = Math.sqrt(1 - y * y);
        const a = i * 2.399963;
        const near = (y + 1) / 2 - (w * 1.5 - 0.25);
        const push = 1 + 0.3 * Math.exp(-near * near * 70) * (w < 1 ? 1 : 0);
        const [px, py, pz] = orbit(ring * Math.cos(a) * push, y * push, ring * Math.sin(a) * push, spin, tip);
        const depth = (1 - pz) / 2;
        const zoom = 2.6 / (2.6 + pz);
        paint.setColor(i % 5 === 0 ? back : front);
        paint.setAlphaf(Math.max(0.06, Math.min(1, depth * 1.1)));
        canvas.drawCircle(size.width / 2 + px * r * zoom, size.height / 2 - py * r * zoom, dot * zoom * (0.4 + depth * 0.7) * (0.6 + push * 0.4), paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={gesture} label="Sphere of dots. Drag to spin, tap for a wave." background={theme.background} hint="Drag to spin, tap for a wave">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
