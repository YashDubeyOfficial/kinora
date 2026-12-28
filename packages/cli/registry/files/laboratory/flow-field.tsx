/**
 * @title Flow Field
 * @category Physics
 * @description Hundreds of strokes follow an invisible current. Put a finger in it and they swirl round.
 * @tags skia, particles, touch
 * @keep tracing every stroke fresh from its seed, so nothing has to be remembered between frames
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface FlowFieldProps {
  /** @default 300 */
  count?: number;
  /** Length of a stroke in steps. @default 14 */
  length?: number;
}

export function FlowField({ count = 300, length = 14 }: FlowFieldProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const inks = [series[0], series[0], series[2], series[1], theme['color-8']].map((c) => Skia.Color(c));
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
      held.value = withSpring(1, spring('medium'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('lazy'));
    },
  });
  const picture = useDerivedValue(() => {
    const [t, fx, fy, pull] = [time.value, x.value, y.value, held.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      const paths = inks.map(() => [Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make()]);
      for (let i = 0; i < count; i++) {
        const age = t * (0.16 + ((i * 7) % 10) * 0.012) + i * 0.618;
        const life = age - Math.floor(age);
        const seed = i * 12.9898 + Math.floor(age) * 78.233;
        const a = Math.sin(seed) * 43758.5453;
        const b = Math.sin(seed * 1.7 + 4) * 24634.6345;
        let px = (a - Math.floor(a)) * (w + 60) - 30;
        let py = (b - Math.floor(b)) * (h + 60) - 30;
        const path = paths[i % inks.length][i % 3];
        // The stroke grows from its seed, travels, then catches up with its own end.
        const head = Math.min(length, life * length * 2);
        const tail = Math.max(0, life * length * 2 - length);
        for (let s = 0; s <= head; s++) {
          if (s >= tail) {
            if (s - 1 < tail) path.moveTo(px, py);
            else path.lineTo(px, py);
          }
          let angle = (Math.sin(px * 0.009 + t * 0.2) + Math.cos(py * 0.008 - t * 0.16) + Math.sin((px + py) * 0.005)) * 1.7;
          let step = 7;
          if (pull > 0.01) {
            const [dx, dy] = [px - fx, py - fy];
            const near = pull * Math.exp(-(dx * dx + dy * dy) / 16000);
            const round = Math.atan2(dy, dx) + 1.75;
            angle += Math.atan2(Math.sin(round - angle), Math.cos(round - angle)) * near;
            step += near * 3;
          }
          px += Math.cos(angle) * step;
          py += Math.sin(angle) * step;
        }
      }
      paths.forEach((set, i) => {
        paint.setColor(inks[i]);
        set.forEach((path, k) => {
          paint.setStrokeWidth(1.6 + k * 1.7);
          canvas.drawPath(path.build(), paint);
        });
      });
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Flowing strokes. Drag to stir them." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
