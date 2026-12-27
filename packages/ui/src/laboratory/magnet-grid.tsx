/**
 * @title Magnet Grid
 * @category Drawing
 * @description A field of needles that all turn to look at your finger.
 * @tags skia, touch
 * @keep near needles growing as well as turning
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface MagnetGridProps {
  /** Distance between needles. @default 27 */
  spacing?: number;
}

export function MagnetGrid({ spacing = 27 }: MagnetGridProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(0.6);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = withSpring(e.x, spring('medium'));
      y.value = withSpring(e.y, spring('medium'));
      held.value = withSpring(1, spring('medium'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x, spring('quicker'));
      y.value = withSpring(e.y, spring('quicker'));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('lazy'));
    },
  });
  const inks = [0, 0.25, 0.5, 0.75, 1].map((t) => Skia.Color(mix(theme['color-7'], theme['accent-9'], t)));
  const picture = useDerivedValue(() => {
    const t = time.value;
    const h = held.value;
    const mx = x.value * h + (size.width / 2 + Math.cos(t) * size.width * 0.36) * (1 - h);
    const my = y.value * h + (size.height / 2 + Math.sin(t * 1.6) * size.height * 0.28) * (1 - h);
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStyle(1);
      paint.setStrokeCap(1);
      for (let gy = spacing / 2; gy < size.height; gy += spacing) {
        for (let gx = spacing / 2; gx < size.width; gx += spacing) {
          const dx = mx - gx;
          const dy = my - gy;
          const d = Math.hypot(dx, dy);
          const pull = Math.exp(-(d * d) / 22000);
          const len = spacing * (0.16 + pull * 0.36);
          const a = Math.atan2(dy, dx);
          paint.setColor(inks[Math.round(pull * 4)]);
          paint.setStrokeWidth(1.8 + pull * 3.4);
          canvas.drawLine(gx - Math.cos(a) * len, gy - Math.sin(a) * len, gx + Math.cos(a) * len, gy + Math.sin(a) * len, paint);
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Needles that follow your finger." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
