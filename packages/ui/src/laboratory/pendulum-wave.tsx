/**
 * @title Pendulum Wave
 * @category Physics
 * @description Pendulums that start together, drift into snakes and crossings, and meet again after a minute. Tap to restart.
 * @tags skia, physics, loop
 * @keep every pendulum making exactly one more swing than its neighbour
 */
import { Skia } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface PendulumWaveProps {
  /** @default 16 */
  count?: number;
  /** Seconds until they line up again. @default 60 */
  cycle?: number;
}

export function PendulumWave({ count = 16, cycle = 60 }: PendulumWaveProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const start = useSharedValue(0);
  const inks = Array.from({ length: count }, (_, i) => Skia.Color(mix(theme['accent-9'], theme['accent-6'], i / Math.max(1, count - 1))));
  const [thread, beam] = [Skia.Color(theme['color-7']), Skia.Color(theme.color)];
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) start.value = time.value;
    },
  });
  const picture = useDerivedValue(() => {
    const t = time.value - start.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, top] = [size.width / 2, size.height * 0.16];
      // Short enough that the widest swing stays on the screen.
      const long = Math.min(size.height * 0.62, (size.width / 2 - 20) / Math.sin(0.5));
      // The last one hangs furthest back, so it is drawn first.
      for (let i = count - 1; i >= 0; i--) {
        const swings = 24 + i;
        const length = long * (24 / swings) ** 2;
        const angle = 0.5 * Math.cos((t * swings * Math.PI * 2) / cycle);
        const x = cx + Math.sin(angle) * length;
        const y = top + Math.cos(angle) * length;
        paint.setColor(thread);
        paint.setStrokeWidth(1);
        canvas.drawLine(cx, top, x, y, paint);
        paint.setColor(inks[i]);
        canvas.drawCircle(x, y, 13 - (i / count) * 5, paint);
      }
      paint.setColor(beam);
      canvas.drawCircle(cx, top, 5, paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Row of pendulums. Tap to start them together." hint="Tap to start them together" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
