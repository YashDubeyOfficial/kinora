/**
 * @title Domino Run
 * @category Physics
 * @description Tap the first one. The rest is out of your hands. Tap again and they all stand back up.
 * @tags skia, loop, touch
 * @keep each one leaning on the next, never lying flat on top of it
 */
import { Skia } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface DominoRunProps {
  /** Dominoes on each shelf. @default 13 */
  count?: number;
  /** @default 4 */
  shelves?: number;
}

export function DominoRun({ count = 13, shelves = 4 }: DominoRunProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const total = count * shelves;
  // How far the fall has run, counted in dominoes.
  const front = useSharedValue(-4);
  const down = useSharedValue(false);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      down.value = !down.value;
      front.value = withTiming(down.value ? total + 12 : -4, { duration: down.value ? total * 74 : 900, easing: down.value ? Easing.linear : Easing.inOut(Easing.cubic) });
    },
  });
  const inks = Array.from({ length: total }, (_, i) => {
    const k = (i / total) * 3;
    const c = mix(series[Math.floor(k) % series.length], series[(Math.floor(k) + 1) % series.length], k % 1);
    return [Skia.Color(c), Skia.Color(mix(c, '#000000', 0.22))];
  });
  const [shelf, dot] = [Skia.Color(theme['color-6']), Skia.Color('#ffffff')];
  const picture = useDerivedValue(() => {
    const run = front.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      // Leaves room on the shelf for the last one to lie down.
      const gap = (w - 60) / (count + 2.7);
      const tall = Math.min(gap * 2.7, (h * 0.66) / shelves - 24);
      const thick = Math.max(5, gap * 0.34);
      const rowGap = (h * 0.68) / shelves;
      // As far as one can lean before it meets the next.
      const lean = Math.asin(Math.min(0.95, (gap - thick) / tall)) * 1.9;
      for (let row = 0; row < shelves; row++) {
        const y = h * 0.17 + (row + 1) * rowGap - 18;
        const way = row % 2 ? -1 : 1;
        paint.setColor(shelf);
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(22, y, w - 44, 7), 3.5, 3.5), paint);
        for (let k = count - 1; k >= 0; k--) {
          const i = row * count + k;
          const t = Math.max(0, Math.min(1, (run - i) / 3.2));
          const last = k === count - 1;
          // Falls faster and faster, then knocks once against its neighbour.
          const fall = t * t * (last ? 1.5 : lean) - (t === 1 ? 0 : Math.max(0, t - 0.85) * 0.25);
          const foot = way > 0 ? 34 + k * gap + thick : w - 34 - k * gap - thick;
          const [body, edge] = inks[i];
          canvas.save();
          canvas.translate(foot, y);
          canvas.rotate(((fall * 180) / Math.PI) * way, 0, 0);
          const x = way > 0 ? -thick : 0;
          paint.setColor(edge);
          canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, -tall, thick, tall), 2.5, 2.5), paint);
          paint.setColor(body);
          canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + (way > 0 ? 0 : thick * 0.28), -tall, thick * 0.72, tall), 2.5, 2.5), paint);
          if (i === 0 && run < 0) {
            paint.setColor(dot);
            canvas.drawCircle(x + thick / 2, -tall + 9, 2.2, paint);
          }
          canvas.restore();
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Row of dominoes. Tap to push the first one." hint="Tap to push the first one" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
