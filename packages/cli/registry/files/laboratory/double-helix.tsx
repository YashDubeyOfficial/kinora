/**
 * @title Double Helix
 * @category Space
 * @description Two strands winding round each other. Drag sideways to wind it, up to stretch it.
 * @tags skia, 3d, gesture
 * @keep rungs and beads sorted together by depth
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { spring, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface DoubleHelixProps {
  /** @default 30 */
  rungs?: number;
}

export function DoubleHelix({ rungs = 30 }: DoubleHelixProps) {
  const theme = useTheme();
  const series = useSeriesColors().map((c) => Skia.Color(c));
  const [size, onLayout] = useStage();
  const time = useSeconds(0.7);
  const turn = useSharedValue(0);
  const twist = useSharedValue(0.38);
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      turn.value += e.changeX * 0.012;
      twist.value = Math.max(0.05, Math.min(0.9, twist.value + e.changeY * 0.0016));
    },
    onDeactivate: (e) => {
      'worklet';
      turn.value = withDecay({ velocity: e.velocityX * 0.012, deceleration: 0.997 });
      twist.value = withSpring(0.38, spring('superBouncy'));
    },
  });
  const wire = Skia.Color(theme['color-7']);
  const picture = useDerivedValue(() => {
    const spin = turn.value + time.value;
    const k = twist.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const r = size.width * 0.27;
      const items: { z: number; x: number; y: number; i: number; side: number }[] = [];
      for (let i = 0; i < rungs; i++) {
        const a = spin + (i - rungs / 2) * k;
        const y = size.height * 0.1 + (size.height * 0.8 * i) / (rungs - 1);
        for (const side of [0, 1]) items.push({ z: Math.sin(a + side * Math.PI), x: size.width / 2 + Math.cos(a + side * Math.PI) * r, y: y + Math.sin(a + side * Math.PI) * 14, i, side });
      }
      items.sort((m, n) => n.z - m.z);
      for (const it of items) {
        const near = 0.5 - it.z * 0.5;
        paint.setColor(wire);
        paint.setAlphaf(0.25 + near * 0.5);
        paint.setStrokeWidth(1.5 + near * 2.2);
        canvas.drawLine(it.x, it.y, size.width / 2, size.height * 0.1 + (size.height * 0.8 * it.i) / (rungs - 1), paint);
        paint.setColor(series[it.side === 0 ? 0 : 2]);
        paint.setAlphaf(0.3 + near * 0.7);
        canvas.drawCircle(it.x, it.y, 5 + near * 9, paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Double helix. Drag to wind it." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
