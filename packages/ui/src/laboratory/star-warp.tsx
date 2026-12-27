/**
 * @title Star Warp
 * @category Space
 * @description Flying through stars. Hold to jump to light speed and steer with your finger.
 * @tags skia, 3d, hold
 * @keep streak length following speed
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface StarWarpProps {
  /** @default 260 */
  count?: number;
}

export function StarWarp({ count = 260 }: StarWarpProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const travel = useSharedValue(0);
  const speed = useSharedValue(0.12);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    travel.value += (speed.value * Math.min(50, timeSincePreviousFrame ?? 16)) / 1000;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      speed.value = withTiming(reduced ? 0.2 : 1.7, { duration: 900 });
    },
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x / size.width - 0.5, spring('slow'));
      y.value = withSpring(e.y / size.height - 0.5, spring('slow'));
    },
    onFinalize: () => {
      'worklet';
      speed.value = withTiming(0.12, { duration: 1300 });
      x.value = withSpring(0, spring('lazy'));
      y.value = withSpring(0, spring('lazy'));
    },
  });
  const inks = ['#ffffff', theme['accent-9'], theme['chart-3'], '#cfe0ff'].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const s = speed.value;
    const t = travel.value;
    const cx = size.width * (0.5 + x.value * 0.5);
    const cy = size.height * (0.5 + y.value * 0.5);
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStyle(1);
      paint.setStrokeCap(1);
      const reach = Math.max(size.width, size.height) * 0.2;
      for (let i = 0; i < count; i++) {
        const a = i * 2.399963;
        const r = 0.18 + ((i * 0.618034) % 1) * 1.6;
        const z = 1 - ((t + i * 0.754877) % 1);
        const tail = Math.min(1, z + s * 0.055 + 0.002);
        const k = reach / (z * 1.4 + 0.05);
        const k2 = reach / (tail * 1.4 + 0.05);
        paint.setColor(inks[i % 7 === 0 ? 1 : i % 11 === 0 ? 2 : i % 2 === 0 ? 0 : 3]);
        paint.setAlphaf(Math.min(1, (1 - z) * 1.5));
        paint.setStrokeWidth(0.7 + (1 - z) * 2.6);
        canvas.drawLine(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k, cx + Math.cos(a) * r * k2, cy + Math.sin(a) * r * k2, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Star field. Hold to speed up." background="#06070f" hint="Hold for light speed" hintColor="rgba(255, 255, 255, 0.55)">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
