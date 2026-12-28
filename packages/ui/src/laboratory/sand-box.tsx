/**
 * @title Sand Box
 * @category Physics
 * @description Pour colored sand with a finger. It piles up, slides and settles one grain at a time.
 * @tags skia, simulation, touch
 * @keep reading the grid from the bottom up, so no grain falls twice in one step
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface SandBoxProps {
  /** Size of a grain in points. @default 7 */
  grain?: number;
  /** How wide the pour is, in grains. @default 3 */
  pour?: number;
}

export function SandBox({ grain = 7, pour = 3 }: SandBoxProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const cols = Math.max(1, Math.floor(size.width / grain));
  const rows = Math.max(1, Math.floor(size.height / grain));
  // 0 is air. Anything else is a color, counted from 1.
  const cells = useSharedValue<number[]>([]);
  const finger = useSharedValue({ on: false, x: 0, y: 0 });
  const tint = useSharedValue(0);
  const tick = useSharedValue(0);
  const shades = 4;
  const inks = series.flatMap((c) => [0, 0.12, 0.24, 0.06].map((k, i) => Skia.Color(mix(c, i === 3 ? '#000000' : '#ffffff', k))));
  useFrameCallback(() => {
    if (size.width === 0) return;
    const n = cols * rows;
    const fresh = cells.value.length !== n;
    const g = fresh ? Array<number>(n).fill(0) : cells.value.slice();
    if (fresh) {
      // Three small dunes to start with.
      for (let x = 0; x < cols; x++) {
        const tall = Math.round(rows * (0.1 + 0.07 * Math.sin(x * 0.16) + 0.05 * Math.sin(x * 0.4 + 1)));
        for (let k = 0; k < tall; k++) g[(rows - 1 - k) * cols + x] = 1 + (Math.floor((k / Math.max(1, tall)) * 2.99) % series.length) * shades + ((x * 7 + k * 13) % shades);
      }
    }
    const f = finger.value;
    tick.value += 1;
    if (f.on) {
      const [cx, cy] = [Math.floor(f.x / grain), Math.floor(f.y / grain)];
      for (let dx = -pour; dx <= pour; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const [x, y] = [cx + dx, cy + dy];
          if (x < 0 || x >= cols || y < 0 || y >= rows || Math.random() > 0.42 || g[y * cols + x]) continue;
          g[y * cols + x] = 1 + (tint.value % series.length) * shades + Math.floor(Math.random() * shades);
        }
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      const flip = (tick.value + pass) % 2 === 0;
      for (let y = rows - 2; y >= 0; y--) {
        for (let i = 0; i < cols; i++) {
          const x = flip ? i : cols - 1 - i;
          const at = y * cols + x;
          const v = g[at];
          if (!v) continue;
          const below = at + cols;
          if (!g[below]) {
            g[below] = v;
            g[at] = 0;
            continue;
          }
          const side = (x + tick.value) % 2 ? 1 : -1;
          for (const s of [side, -side]) {
            if (x + s < 0 || x + s >= cols || g[below + s] || g[at + s]) continue;
            g[below + s] = v;
            g[at] = 0;
            break;
          }
        }
      }
    }
    cells.value = g;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      tint.value += 1;
      finger.value = { on: true, x: e.x, y: e.y };
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { on: true, x: e.x, y: e.y };
    },
    onFinalize: () => {
      'worklet';
      finger.value = { ...finger.value, on: false };
    },
  });
  const picture = useDerivedValue(() => {
    const g = cells.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      if (g.length !== cols * rows) return;
      paint.setAntiAlias(false);
      const drop = size.height - rows * grain;
      const wide = size.width / cols;
      // Neighbours of one color are drawn as a single bar.
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; ) {
          const v = g[y * cols + x];
          let end = x + 1;
          while (end < cols && g[y * cols + end] === v) end++;
          if (v) {
            paint.setColor(inks[(v - 1) % inks.length]);
            canvas.drawRect(Skia.XYWHRect(x * wide, drop + y * grain, (end - x) * wide + 0.4, grain + 0.4), paint);
          }
          x = end;
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Sand box. Hold to pour sand." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
