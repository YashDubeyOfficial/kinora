/**
 * @title Cloth
 * @category Physics
 * @description A flag pinned along the top. Grab it anywhere, pull hard, let it swing.
 * @tags skia, physics, touch
 * @keep positions stored with their last position, so speed never has to be tracked
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

const COLS = 17;
const ROWS = 19;

export interface ClothProps {
  /** @default 1 */
  gravity?: number;
  /** Side wind. @default 0.5 */
  wind?: number;
}

export function Cloth({ gravity = 1, wind = 0.5 }: ClothProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const gap = (size.width * 0.8) / (COLS - 1);
  const at = useSharedValue<number[]>([]);
  const old = useSharedValue<number[]>([]);
  const finger = useSharedValue({ on: false, x: 0, y: 0, i: -1 });
  const clock = useSharedValue(0);

  useFrameCallback(({ timeSinceFirstFrame }) => {
    if (gap <= 0) return;
    const left = size.width * 0.1;
    const top = size.height * 0.12;
    let p = at.value;
    let q = old.value;
    if (p.length !== COLS * ROWS * 2) {
      p = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) p.push(left + c * gap, top + r * gap);
      q = p.slice();
    } else {
      p = p.slice();
      q = q.slice();
    }
    const t = timeSinceFirstFrame / 1000;
    const f = finger.value;
    for (let i = 0; i < COLS * ROWS; i++) {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      if (r === 0 && c % 4 === 0) continue;
      const x = p[i * 2];
      const y = p[i * 2 + 1];
      const gust = Math.sin(t * 1.7 + r * 0.25) * Math.sin(t * 0.6 + c * 0.2);
      p[i * 2] = x + (x - q[i * 2]) * 0.985 + gust * wind * 0.12;
      p[i * 2 + 1] = y + (y - q[i * 2 + 1]) * 0.985 + gravity * 0.22;
      q[i * 2] = x;
      q[i * 2 + 1] = y;
    }
    for (let pass = 0; pass < 5; pass++) {
      if (f.on && f.i >= 0) {
        p[f.i * 2] = f.x;
        p[f.i * 2 + 1] = f.y;
      }
      for (let i = 0; i < COLS * ROWS; i++) {
        const c = i % COLS;
        const r = Math.floor(i / COLS);
        for (const j of [c < COLS - 1 ? i + 1 : -1, r < ROWS - 1 ? i + COLS : -1]) {
          if (j < 0) continue;
          const dx = p[j * 2] - p[i * 2];
          const dy = p[j * 2 + 1] - p[i * 2 + 1];
          const d = Math.hypot(dx, dy) || 0.001;
          const pull = ((d - gap) / d) * 0.5;
          const fixedI = r === 0 && c % 4 === 0;
          const fixedJ = j < COLS && (j % COLS) % 4 === 0;
          if (!fixedI) {
            p[i * 2] += dx * pull * (fixedJ ? 2 : 1);
            p[i * 2 + 1] += dy * pull * (fixedJ ? 2 : 1);
          }
          if (!fixedJ) {
            p[j * 2] -= dx * pull * (fixedI ? 2 : 1);
            p[j * 2 + 1] -= dy * pull * (fixedI ? 2 : 1);
          }
        }
      }
    }
    at.value = p;
    old.value = q;
    clock.value = t;
  });

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      let best = -1;
      let near = 70;
      for (let i = COLS; i < COLS * ROWS; i++) {
        const d = Math.hypot(at.value[i * 2] - e.x, at.value[i * 2 + 1] - e.y);
        if (d < near) {
          near = d;
          best = i;
        }
      }
      finger.value = { on: true, x: e.x, y: e.y, i: best };
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { on: true, x: e.x, y: e.y, i: finger.value.i };
    },
    onFinalize: () => {
      'worklet';
      finger.value = { on: false, x: 0, y: 0, i: -1 };
    },
  });

  const [a, b] = [theme['accent-9'], theme['chart-3']];
  const shades = [a, b].map((c) => Array.from({ length: 9 }, (_, i) => Skia.Color(i < 4 ? mix(c, '#000000', (4 - i) * 0.09) : mix(c, '#ffffff', (i - 4) * 0.08))));
  const pin = Skia.Color(theme.color);
  const picture = useDerivedValue(() => {
    const p = at.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      if (p.length === 0) return;
      for (let r = 0; r < ROWS - 1; r++) {
        for (let c = 0; c < COLS - 1; c++) {
          const i = r * COLS + c;
          const [x1, y1, x2, y2] = [p[i * 2], p[i * 2 + 1], p[(i + 1) * 2], p[(i + 1) * 2 + 1]];
          const [x3, y3, x4, y4] = [p[(i + COLS + 1) * 2], p[(i + COLS + 1) * 2 + 1], p[(i + COLS) * 2], p[(i + COLS) * 2 + 1]];
          // Squeezed cells face away from the light, stretched ones toward it.
          const lean = (x2 - x1) / gap - 1 + ((y2 - y1) / gap) * 0.9;
          const shade = Math.max(0, Math.min(8, Math.round(4 + lean * 9)));
          paint.setColor(shades[Math.floor(r / 3) % 2][shade]);
          const path = Skia.PathBuilder.Make().moveTo(x1, y1).lineTo(x2 + 0.6, y2).lineTo(x3 + 0.6, y3 + 0.6).lineTo(x4, y4 + 0.6).close().build();
          canvas.drawPath(path, paint);
        }
      }
      paint.setColor(pin);
      for (let c = 0; c < COLS; c += 4) canvas.drawCircle(p[c * 2], p[c * 2 + 1], 4.5, paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Cloth. Grab and pull it." background={theme.background} hint="Grab the cloth and pull">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
