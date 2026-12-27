/**
 * @title Ribbon Knot
 * @category Space
 * @description A tube tied through itself, drawn as short strokes from back to front.
 * @tags skia, 3d, gesture
 * @keep the depth sort, which is what makes the crossings read
 */
import { Skia } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useSeconds, useStage } from './kit';

export interface RibbonKnotProps {
  /** Turns around the ring. @default 2 */
  p?: number;
  /** Turns through the hole. @default 3 */
  q?: number;
  /** @default 34 */
  thickness?: number;
}

export function RibbonKnot({ p = 2, q = 3, thickness = 34 }: RibbonKnotProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(0.3);
  const { yaw, pitch, pan } = useOrbit(0.5, 0.5);
  const steps = 260;
  const shades = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23;
    const base = mix(theme['accent-9'], theme['chart-3'], 0.5 - 0.5 * Math.cos(t * Math.PI * 2));
    return { body: Skia.Color(base), dark: Skia.Color(mix(base, '#000000', 0.36)), light: Skia.Color(mix(base, '#ffffff', 0.5)) };
  });
  const picture = useDerivedValue(() => {
    const spin = yaw.value + time.value;
    const tip = pitch.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const r = Math.min(size.width, size.height) * 0.142;
      const points: [number, number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const ring = 1.75 + 0.8 * Math.cos(q * t);
        const [x, y, z] = orbit(ring * Math.cos(p * t), 0.8 * Math.sin(q * t) * 1.25, ring * Math.sin(p * t), spin, tip);
        const zoom = 7 / (7 + z);
        points.push([size.width / 2 + x * r * zoom, size.height / 2 - y * r * zoom, z]);
      }
      const order = Array.from({ length: steps }, (_, i) => i).sort((a, b) => points[b][2] - points[a][2]);
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      // Neighbours are redrawn on top of each edge, or every cap would leave a ring.
      const run = (from: number, to: number, dx: number, dy: number) => {
        const path = Skia.PathBuilder.Make();
        for (let k = from; k <= to; k++) {
          const [x, y] = points[(k + steps) % steps];
          k === from ? path.moveTo(x + dx, y + dy) : path.lineTo(x + dx, y + dy);
        }
        return path.build();
      };
      for (const i of order) {
        const w = (thickness * 7) / (7 + points[i][2]);
        const shade = shades[Math.floor((i / steps) * 24) % 24];
        paint.setStrokeWidth(w);
        paint.setColor(shade.dark);
        canvas.drawPath(run(i, i + 1, 0, 0), paint);
        paint.setStrokeWidth(w * 0.78);
        paint.setColor(shade.body);
        canvas.drawPath(run(i - 4, i + 5, -w * 0.05, -w * 0.07), paint);
        paint.setStrokeWidth(w * 0.14);
        paint.setColor(shade.light);
        canvas.drawPath(run(i - 4, i + 5, -w * 0.17, -w * 0.2), paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Knotted ribbon. Drag to turn it." background={theme.background} hint="Drag to turn it">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
