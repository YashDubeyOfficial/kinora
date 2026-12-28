/**
 * @title Pop-up Book
 * @category Space
 * @description A paper village that stands up as the book opens. On a foldable it follows the hinge, and everywhere else it follows your finger.
 * @tags 3d, foldable, gesture
 * @keep the paper mechanism in lift, which keeps every card square to both pages at any angle
 */
import { useEffect } from 'react';
import { usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { Skia } from '@shopify/react-native-skia';
import { mix, spring, useFold, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, rgb, Stage, useStage } from './kit';

export interface PopUpBookProps {
  /** How far above the book you are, in degrees. @default 34 */
  tilt?: number;
  /** Height of the paper village. @default 1 */
  height?: number;
}

type Point = [number, number];
interface Shape {
  color: number[];
  /** Distance from the spine, then height. */
  points: Point[];
}
/** One folded card. Each side is drawn on its own half. */
interface Card {
  /** Where it is glued along the spine, from the back at -1 to the front at 1. */
  z: number;
  left: Shape[];
  right: Shape[];
}

const pine = (u: number, h: number, w: number): Point[] => [[u - w, 0.08], [u - w * 0.35, h * 0.55], [u - w * 0.65, h * 0.55], [u, h], [u + w * 0.65, h * 0.55], [u + w * 0.35, h * 0.55], [u + w, 0.08]];
const half = (cy: number, r: number): Point[] => Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });

export function PopUpBook({ tilt = 34, height = 1 }: PopUpBookProps) {
  const [size, onLayout] = useStage();
  const theme = useTheme();
  const colors = useSeriesColors();
  const { posture, angle } = useFold();
  const folds = posture !== 'flat';
  // 0 is shut and 1 is flat open.
  const open = useSharedValue(0.1);
  const from = useSharedValue(0);

  useEffect(() => {
    open.value = withSpring(folds ? Math.max(0.04, angle / 180) : 1, spring(folds ? 'quick' : 'lazy'));
  }, [angle, folds, open]);

  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      from.value = open.value;
    },
    onUpdate: (e) => {
      'worklet';
      open.value = Math.max(0.04, Math.min(1, from.value - e.translationY / Math.max(1, size.height * 0.55)));
    },
    onDeactivate: (e) => {
      'worklet';
      const next = open.value - e.velocityY / 2400;
      open.value = withSpring(Math.max(0.04, Math.min(1, next)), spring('medium'));
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) open.value = withSpring(open.value > 0.5 ? 0.12 : 1, spring('lazy'));
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const [ember, teal, gold, pink] = colors;
  const c = (color: string) => rgb(color);
  const wall = c(mix(gold, '#ffffff', 0.72));
  const roof = c(ember);
  const glass = c(mix(gold, '#ffffff', 0.2));
  const far = c(mix(pink, '#ffffff', 0.25));
  const near = c(mix(teal, '#0a2a2a', 0.2));
  const snow = c('#ffffff');
  const pages = [c(mix(teal, '#ffffff', 0.62)), c(mix(teal, '#ffffff', 0.7))];
  const cover = c(mix(ember, '#000000', 0.35));

  const cards: Card[] = [
    { z: -0.72, left: [{ color: c(gold), points: half(0.98, 0.34) }], right: [{ color: c(gold), points: half(0.98, 0.34) }] },
    {
      z: -0.46,
      left: [{ color: far, points: [[0, 0], [0.98, 0], [0.8, 0.34], [0.52, 0.86], [0.24, 0.5], [0, 0.72]] }, { color: snow, points: [[0.52, 0.86], [0.61, 0.69], [0.53, 0.73], [0.46, 0.66], [0.41, 0.72]] }],
      right: [{ color: far, points: [[0, 0], [0.98, 0], [0.86, 0.3], [0.68, 0.52], [0.54, 0.4], [0.2, 0.98], [0, 0.72]] }, { color: snow, points: [[0.2, 0.98], [0.32, 0.78], [0.24, 0.81], [0.17, 0.74], [0.1, 0.85]] }],
    },
    {
      z: -0.08,
      left: [{ color: near, points: [[0, 0], [0.94, 0], [0.94, 0.08], [0, 0.12]] }, { color: near, points: pine(0.32, 0.52, 0.12) }, { color: near, points: pine(0.58, 0.68, 0.15) }, { color: near, points: pine(0.83, 0.46, 0.1) }],
      right: [{ color: near, points: [[0, 0], [0.94, 0], [0.94, 0.08], [0, 0.12]] }, { color: near, points: pine(0.4, 0.62, 0.14) }, { color: near, points: pine(0.68, 0.44, 0.11) }, { color: near, points: pine(0.86, 0.56, 0.1) }],
    },
    {
      z: 0.38,
      left: [{ color: wall, points: [[0, 0], [0.3, 0], [0.3, 0.26], [0, 0.26]] }, { color: roof, points: [[0, 0.52], [0.38, 0.23], [0, 0.23]] }, { color: glass, points: [[0.11, 0.08], [0.21, 0.08], [0.21, 0.19], [0.11, 0.19]] }],
      right: [{ color: wall, points: [[0, 0], [0.3, 0], [0.3, 0.26], [0, 0.26]] }, { color: roof, points: [[0, 0.52], [0.38, 0.23], [0, 0.23]] }, { color: roof, points: [[0.1, 0], [0.21, 0], [0.21, 0.18], [0.1, 0.18]] }],
    },
  ];

  const picture = useDerivedValue(() => {
    const { width: W, height: H } = size;
    // Each page rises by this much from the table.
    const phi = (1 - open.value) * 1.42;
    const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
    const pitch = (tilt / 180) * Math.PI;
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
    const unit = Math.min(W * 0.34, H * 0.36);
    const place = (x: number, y: number, z: number): Point => {
      const k = 5.2 / (5.2 - (y * sp + z * cp));
      return [W / 2 + x * k * unit, H * 0.6 - (y * cp - z * sp) * k * unit];
    };
    // A card glued square to both pages. Its fold leans back as the book closes.
    const splay = 1.36;
    const [ss, sc] = [Math.sin(splay), Math.cos(splay)];
    const rise = Math.hypot(sc, sin * ss);
    const lift = (side: number, z: number, u: number, v: number): Point => {
      const h = (v * height) / rise;
      return place(side * cos * ss * u, sin * ss * u + sc * h, z + sc * u - sin * ss * h);
    };
    return paintPicture((canvas, paint) => {
      const fill = (points: Point[], color: number[], light: number, alpha = 1) => {
        const path = Skia.PathBuilder.Make();
        points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
        path.close();
        paint.setColor(new Float32Array([color[0] * light, color[1] * light, color[2] * light, alpha]));
        canvas.drawPath(path.build(), paint);
      };
      if (W === 0) return;
      for (const side of [-1, 1]) {
        const page = (a: number, z: number, down: number) => place(side * cos * a, sin * a - down, z);
        const light = side < 0 ? 1 - sin * 0.3 : 1 - sin * 0.08;
        fill([page(0, -0.98, 0.05), page(1.14, -0.98, 0.05), page(1.14, 0.98, 0.05), page(0, 0.98, 0.05)], cover, light);
        fill([page(0, -0.92, 0), page(1.08, -0.92, 0), page(1.08, 0.92, 0), page(0, 0.92, 0)], pages[side < 0 ? 0 : 1], light);
      }
      for (const card of cards) {
        for (const side of [-1, 1]) {
          const shapes = side < 0 ? card.left : card.right;
          const light = side < 0 ? 0.86 - sin * 0.16 : 1 - sin * 0.06;
          // Soft contact shadow on the page in front of the card.
          const reach = Math.max(...shapes[0].points.map((p) => p[0]));
          fill([place(0, 0, card.z), place(side * cos * reach * ss, sin * reach * ss, card.z + reach * sc), place(side * cos * reach * ss, sin * reach * ss, card.z + reach * sc + 0.16), place(0, 0, card.z + 0.16)], [0, 0, 0], 1, 0.09 * open.value);
          for (const s of shapes) fill(s.points.map(([u, v]) => lift(side, card.z, u, v)), s.color, light);
        }
      }
    });
  });

  return (
    <Stage
      onLayout={onLayout}
      gesture={gesture}
      background={theme['color-2']}
      label="A pop-up book. Drag up to open it and down to close it."
      hint={folds ? 'Fold the phone' : 'Drag up to open, down to close'}
    >
      <PictureFill picture={picture} />
    </Stage>
  );
}
