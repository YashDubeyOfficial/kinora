/**
 * @title Spiro Wheel
 * @category Drawing
 * @description The gear toy from the kitchen table. Drag to change the gears and watch the flower rebuild.
 * @tags skia, drawing, maths
 * @keep gear sizes landing on whole teeth, so every curve closes
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface SpiroWheelProps {
  /** Teeth on the small gear, out of 96. @default 35 */
  teeth?: number;
  /** Pen position on the gear, 0.2 to 1.4. @default 0.85 */
  pen?: number;
}

export function SpiroWheel({ teeth = 35, pen = 0.85 }: SpiroWheelProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(0.08);
  const gear = useSharedValue(teeth);
  const hole = useSharedValue(pen);
  const start = useSharedValue({ gear: teeth, hole: pen });
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      start.value = { gear: gear.value, hole: hole.value };
    },
    onUpdate: (e) => {
      'worklet';
      gear.value = Math.max(12, Math.min(80, start.value.gear + e.translationX / 7));
      hole.value = Math.max(0.2, Math.min(1.4, start.value.hole - e.translationY / 260));
    },
    onDeactivate: () => {
      'worklet';
      gear.value = withSpring(Math.round(gear.value), spring('slow'));
    },
  });
  const inks = [0, 0.33, 0.66, 1].map((t) => Skia.Color(mix(theme['accent-9'], theme['chart-3'], t)));
  const picture = useDerivedValue(() => {
    const g = gear.value;
    const d = hole.value;
    const spin = time.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const big = Math.min(size.width, size.height) * 0.42;
      const small = (big * g) / 96;
      const reach = big / Math.max(big - small + small * d, 1);
      paint.setStyle(1);
      paint.setStrokeWidth(1.5);
      const turns = 36;
      for (let layer = 0; layer < 4; layer++) {
        const path = Skia.PathBuilder.Make();
        const from = layer * 9;
        for (let i = 0; i <= 9 * 70; i++) {
          const t = ((from + i / 70) / turns) * turns * Math.PI * 2;
          const k = (big - small) / small;
          const x = (big - small) * Math.cos(t + spin) + small * d * Math.cos(k * t - spin);
          const y = (big - small) * Math.sin(t + spin) - small * d * Math.sin(k * t - spin);
          const px = size.width / 2 + x * reach;
          const py = size.height / 2 + y * reach;
          i === 0 ? path.moveTo(px, py) : path.lineTo(px, py);
        }
        paint.setColor(inks[layer]);
        canvas.drawPath(path.build(), paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Gear drawing. Drag to change the gears." background={theme.background} hint="Drag sideways for the gear, up for the pen">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
