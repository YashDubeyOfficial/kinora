/**
 * @title Wave Field
 * @category Space
 * @description A sea of posts seen from above. Your finger is a stone moving under the surface.
 * @tags skia, 3d, touch
 * @keep the back rows drawn first
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface WaveFieldProps {
  /** Posts per row. @default 22 */
  columns?: number;
  /** @default 1 */
  speed?: number;
}

export function WaveField({ columns = 22, speed = 1 }: WaveFieldProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const inks = [0, 0.25, 0.5, 0.75, 1].map((t) => Skia.Color(mix(theme['accent-5'], theme['accent-9'], t)));
  const rows = 26;
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = (e.x / size.width) * 2 - 1;
      y.value = Math.max(0, (e.y / size.height - 0.24) / 0.7);
      held.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = (e.x / size.width) * 2 - 1;
      y.value = Math.max(0, (e.y / size.height - 0.24) / 0.7);
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('superBouncy'));
    },
  });
  const picture = useDerivedValue(() => {
    const t = time.value;
    const [fx, fy, h] = [x.value, y.value, held.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      if (size.width === 0) return;
      paint.setStrokeCap(1);
      paint.setStyle(1);
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        const near = 0.42 + v * v * 1.05;
        const sy = size.height * (0.26 + 0.7 * v ** 1.35);
        for (let c = 0; c < columns; c++) {
          const u = (c / (columns - 1)) * 2 - 1;
          const sx = size.width / 2 + u * size.width * 0.62 * near;
          if (sx < -10 || sx > size.width + 10) continue;
          const swell = Math.sin(u * 3.2 + t * 1.3) * 0.5 + Math.sin(v * 7 - t * 1.7 + u * 1.4) * 0.5;
          const dx = (sx / size.width) * 2 - 1 - fx;
          const dy = (v ** 1.35 - fy) * 1.6;
          const bump = h * Math.exp(-(dx * dx + dy * dy) * 7) * 2.4;
          const tall = Math.max(0.08, 0.55 + swell * 0.5 + bump) * 30 * near;
          paint.setStrokeWidth(4.6 * near);
          paint.setColor(inks[Math.max(0, Math.min(4, Math.round((swell * 0.5 + 0.5 + bump * 0.4) * 4)))]);
          canvas.drawLine(sx, sy, sx, sy - tall, paint);
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Field of posts. Drag to raise them." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
