/**
 * @title Gear Train
 * @category Physics
 * @description Turn any gear and the whole chain answers, big ones slowly and small ones fast.
 * @tags skia, gesture, mechanics
 * @keep working out each gear from the one before it, so the teeth always meet
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface GearTrainProps {
  /** Teeth on each gear, 4 to 6 gears look best. */
  teeth?: number[];
}

const TEETH = [18, 10, 24, 12, 16];
const TURNS = [0.25, 1.15, 2.35, 0.9];

export function GearTrain({ teeth = TEETH }: GearTrainProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const angle = useSharedValue(0);
  const held = useSharedValue(0);
  // Laid out in teeth first, then scaled to fit the stage.
  const gears = teeth.reduce<{ x: number; y: number; n: number; way: number }[]>((all, n, i) => {
    const last = all[i - 1];
    if (!last) return [{ x: 0, y: 0, n, way: 0 }];
    const way = TURNS[(i - 1) % TURNS.length];
    const far = (last.n + n) / 2;
    return [...all, { x: last.x + Math.cos(way) * far, y: last.y + Math.sin(way) * far, n, way }];
  }, []);
  const edge = (f: (g: { x: number; y: number; n: number }) => number, pick: (...v: number[]) => number) => pick(...gears.map(f));
  const [x0, x1] = [edge((g) => g.x - g.n / 2 - 1, Math.min), edge((g) => g.x + g.n / 2 + 1, Math.max)];
  const [y0, y1] = [edge((g) => g.y - g.n / 2 - 1, Math.min), edge((g) => g.y + g.n / 2 + 1, Math.max)];
  const unit = Math.min((size.width - 32) / (x1 - x0), (size.height * 0.74) / (y1 - y0));
  const placed = gears.map((g) => ({ ...g, x: size.width / 2 + (g.x - (x0 + x1) / 2) * unit, y: size.height * 0.46 + (g.y - (y0 + y1) / 2) * unit, r: (g.n / 2) * unit }));
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      let near = 1e9;
      placed.forEach((g, i) => {
        const d = Math.hypot(e.x - g.x, e.y - g.y) - g.r;
        if (d < near) {
          near = d;
          held.value = i;
        }
      });
      angle.value = angle.value + 0;
    },
    onUpdate: (e) => {
      'worklet';
      const g = placed[held.value];
      const [dx, dy] = [e.x - g.x, e.y - g.y];
      const turn = (dx * e.changeY - dy * e.changeX) / Math.max(400, dx * dx + dy * dy);
      angle.value += (turn * g.n * (held.value % 2 ? -1 : 1)) / placed[0].n;
    },
    onDeactivate: (e) => {
      'worklet';
      const g = placed[held.value];
      const [dx, dy] = [e.x - g.x, e.y - g.y];
      const spin = (dx * e.velocityY - dy * e.velocityX) / Math.max(400, dx * dx + dy * dy);
      angle.value = withDecay({ velocity: (spin * g.n * (held.value % 2 ? -1 : 1)) / placed[0].n, deceleration: 0.9985 });
    },
  });
  const inks = gears.map((_, i) => [series[i % series.length], mix(series[i % series.length], '#000000', 0.2), mix(series[i % series.length], '#ffffff', 0.4)].map((c) => Skia.Color(c)));
  const [hole, shadow] = [Skia.Color(theme.background), Skia.Color(theme['color-4'])];
  const picture = useDerivedValue(() => {
    const first = angle.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      let turn = first;
      const spun = placed.map((g, i) => {
        if (i > 0) turn = g.way + Math.PI - Math.PI / g.n + ((g.way - turn) * placed[i - 1].n) / g.n;
        return turn;
      });
      const body = (g: (typeof placed)[number], a: number, grow: number) => {
        'worklet';
        const path = Skia.PathBuilder.Make();
        const step = (Math.PI * 2) / g.n;
        const [out, low] = [g.r + unit * 0.38 + grow, g.r - unit * 0.46 + grow];
        for (let k = 0; k < g.n; k++) {
          const mid = a + k * step;
          for (const [at, r] of [[-0.3, low], [-0.14, out], [0.14, out], [0.3, low]]) {
            const [x, y] = [g.x + Math.cos(mid + at * step) * r, g.y + Math.sin(mid + at * step) * r];
            if (k === 0 && at === -0.3) path.moveTo(x, y);
            else path.lineTo(x, y);
          }
        }
        return path.close().build();
      };
      paint.setStrokeJoin(1);
      placed.forEach((g, i) => {
        canvas.save();
        canvas.translate(0, 5);
        paint.setColor(shadow);
        canvas.drawPath(body(g, spun[i], 0), paint);
        canvas.restore();
      });
      placed.forEach((g, i) => {
        const [ink, dark, light] = inks[i];
        paint.setColor(ink);
        canvas.drawPath(body(g, spun[i], 0), paint);
        paint.setStyle(1);
        paint.setStrokeWidth(Math.max(1.5, unit * 0.22));
        paint.setColor(light);
        canvas.drawCircle(g.x, g.y, g.r - unit * 0.95, paint);
        paint.setStyle(0);
        const arms = g.n > 14 ? 5 : 3;
        const reach = g.r * 0.56;
        paint.setColor(hole);
        if (g.n > 9) {
          for (let k = 0; k < arms; k++) {
            const a = spun[i] + ((k + 0.5) / arms) * Math.PI * 2;
            canvas.drawCircle(g.x + Math.cos(a) * reach, g.y + Math.sin(a) * reach, g.r * (arms === 5 ? 0.2 : 0.18), paint);
          }
        }
        paint.setColor(dark);
        canvas.drawCircle(g.x, g.y, g.r * 0.2, paint);
        paint.setColor(light);
        canvas.drawCircle(g.x + Math.cos(spun[i]) * g.r * 0.09, g.y + Math.sin(spun[i]) * g.r * 0.09, g.r * 0.06, paint);
      });
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Gears. Drag one to turn them all." hint="Turn any gear" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
