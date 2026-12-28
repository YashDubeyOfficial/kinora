/**
 * @title Life Grid
 * @category Physics
 * @description Cells that live, breed and die by two short rules. Draw a few more and see what they become.
 * @tags skia, simulation, touch
 * @keep the age of every cell, which gives the pattern its color
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface LifeGridProps {
  /** Steps each second. @default 8 */
  speed?: number;
  /** Size of a cell in points. @default 15 */
  cell?: number;
}

export function LifeGrid({ speed = 8, cell = 15 }: LifeGridProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const cols = Math.max(3, Math.round(size.width / cell));
  const w = size.width / cols;
  const rows = Math.max(3, Math.floor(size.height / Math.max(1, w)));
  const now = useSharedValue<number[]>([]);
  const before = useSharedValue<number[]>([]);
  const part = useSharedValue(0);
  const drawing = useSharedValue(false);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (size.width === 0) return;
    const n = cols * rows;
    if (now.value.length !== n) {
      now.value = Array.from({ length: n }, (_, i) => (Math.abs(Math.sin(i * 127.1) * 43758.5) % 1 > 0.74 ? 1 : 0));
      before.value = now.value;
    }
    part.value += (Math.min(40, timeSincePreviousFrame ?? 16) / 1000) * speed * (drawing.value ? 0.25 : 1);
    if (part.value < 1) return;
    part.value = 0;
    const g = now.value;
    const next = Array<number>(n);
    let alive = 0;
    for (let y = 0; y < rows; y++) {
      const [up, down] = [((y + rows - 1) % rows) * cols, ((y + 1) % rows) * cols];
      for (let x = 0; x < cols; x++) {
        const [l, r, here] = [(x + cols - 1) % cols, (x + 1) % cols, y * cols];
        const near = (g[up + l] ? 1 : 0) + (g[up + x] ? 1 : 0) + (g[up + r] ? 1 : 0) + (g[here + l] ? 1 : 0) + (g[here + r] ? 1 : 0) + (g[down + l] ? 1 : 0) + (g[down + x] ? 1 : 0) + (g[down + r] ? 1 : 0);
        const age = g[here + x];
        next[here + x] = near === 3 || (age && near === 2) ? Math.min(12, age + 1) : 0;
        if (next[here + x]) alive++;
      }
    }
    // A world that has nearly died out gets a few new sparks.
    if (alive < n * 0.03) for (let i = 0; i < 40; i++) next[Math.floor(Math.random() * n)] = 1;
    before.value = g;
    now.value = next;
  });
  const put = (px: number, py: number) => {
    'worklet';
    const g = now.value.slice();
    if (g.length !== cols * rows) return;
    const [cx, cy] = [Math.floor(px / w), Math.floor(py / w)];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const [x, y] = [cx + dx, cy + dy];
      if (x >= 0 && x < cols && y >= 0 && y < rows && !g[y * cols + x] && (dx + dy === 0 || Math.random() > 0.5)) g[y * cols + x] = 1;
    }
    now.value = g;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      drawing.value = true;
      put(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      put(e.x, e.y);
    },
    onFinalize: () => {
      'worklet';
      drawing.value = false;
    },
  });
  const inks = Array.from({ length: 13 }, (_, i) => Skia.Color(i < 6 ? mix(theme['chart-3'], theme['accent-9'], i / 5) : mix(theme['accent-9'], theme['accent-12'], (i - 5) / 7)));
  const rest = Skia.Color(theme['color-3']);
  const picture = useDerivedValue(() => {
    const [g, old, p] = [now.value, before.value, Math.min(1, part.value * 1.6)];
    return paintPicture((canvas, paint) => {
      'worklet';
      if (g.length !== cols * rows) return;
      const top = (size.height - rows * w) / 2;
      for (let i = 0; i < g.length; i++) {
        const [x, y] = [((i % cols) + 0.5) * w, top + (Math.floor(i / cols) + 0.5) * w];
        const [age, was] = [g[i], old[i]];
        if (!age && !was) {
          paint.setColor(rest);
          canvas.drawCircle(x, y, 1.6, paint);
          continue;
        }
        const k = age && was ? 1 : age ? p : 1 - p;
        if (k < 0.05) continue;
        const r = w * 0.44 * k;
        paint.setColor(inks[age || was]);
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - r, y - r, r * 2, r * 2), r * 0.7, r * 0.7), paint);
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Life grid. Drag to add cells." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
