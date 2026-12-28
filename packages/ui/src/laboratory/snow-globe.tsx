/**
 * @title Snow Globe
 * @category Physics
 * @description A small house under glass. Shake it by dragging and the snow takes its time coming down.
 * @tags skia, particles, gesture
 * @keep the snow feeling the movement of the globe, not of the finger
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface SnowGlobeProps {
  /** @default 220 */
  flakes?: number;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** Height of the ground at `x`, both counted in globe radii. */
const ground = (x: number) => {
  'worklet';
  return 0.52 - 0.1 * Math.cos(x * 2.1) + 0.03 * Math.sin(x * 6);
};

export function SnowGlobe({ flakes = 220 }: SnowGlobeProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const R = Math.min(size.width * 0.38, size.height * 0.27);
  const snow = useSharedValue<Flake[]>([]);
  const at = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0 });
  const finger = useSharedValue({ on: false, x: 0, y: 0 });
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (size.width === 0) return;
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    const g = at.value;
    const f = finger.value;
    const [gx, gy] = f.on ? [f.x, f.y] : [0, 0];
    const vx = (g.vx + (gx - g.x) * 260 * dt) * (1 - 15 * dt);
    const vy = (g.vy + (gy - g.y) * 260 * dt) * (1 - 15 * dt);
    at.value = { x: g.x + vx * dt, y: g.y + vy * dt, vx, vy };
    // What the snow feels is the globe speeding up or slowing down.
    const [ax, ay] = [(vx - g.vx) / R, (vy - g.vy) / R];
    const list = snow.value.length === flakes ? snow.value : Array.from({ length: flakes }, (_, i) => {
      const [a, d] = [i * 2.39996, Math.sqrt((i + 0.5) / flakes) * 0.9];
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: 0, r: 0.008 + ((i * 7) % 10) * 0.0013 };
    });
    const hard = Math.hypot(ax, ay) > 0.12;
    snow.value = list.map((s, i) => {
      const floor = ground(s.x);
      const resting = s.y >= floor - 0.012;
      if (resting && !hard) return { ...s, vx: 0, vy: 0, y: floor - 0.01 };
      const kick = resting ? 1.5 : 0.8;
      let nvx = (s.vx - ax * kick * (0.6 + ((i * 13) % 10) * 0.08)) * (1 - 1.5 * dt) + Math.sin(i + s.y * 9) * 0.12 * dt;
      let nvy = (s.vy - ay * kick * (0.6 + ((i * 17) % 10) * 0.08) - (resting ? 0.5 + ((i * 11) % 10) * 0.09 : 0)) * (1 - 1.5 * dt) + (0.16 + s.r * 9) * dt;
      let [x, y] = [s.x + nvx * dt, s.y + nvy * dt];
      const d = Math.hypot(x, y);
      if (d > 0.95) {
        const [nx, ny] = [x / d, y / d];
        [x, y] = [nx * 0.95, ny * 0.95];
        const out = nvx * nx + nvy * ny;
        if (out > 0) [nvx, nvy] = [nvx - nx * out * 1.4, nvy - ny * out * 1.4];
      }
      if (y > ground(x)) [y, nvx, nvy] = [ground(x) - 0.01, 0, 0];
      return { ...s, x, y, vx: nvx, vy: nvy };
    });
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      finger.value = { on: true, x: 0, y: 0 };
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { on: true, x: Math.max(-90, Math.min(90, e.translationX)), y: Math.max(-90, Math.min(90, e.translationY)) };
    },
    onFinalize: () => {
      'worklet';
      finger.value = { on: false, x: 0, y: 0 };
    },
  });
  const [sky, hill, land, white, wall, roof, door, glow, tree, treeDark, wood, woodDark, shade] = [mix(series[5], '#16204a', 0.72), mix(series[5], '#27356b', 0.6), '#e9eefb', '#ffffff', series[0], '#f7f4ff', mix(series[0], '#000000', 0.45), '#ffd98a', mix(series[1], '#0d3a33', 0.45), mix(series[1], '#0d3a33', 0.7), mix(theme['accent-9'], '#3a1710', 0.62), mix(theme['accent-9'], '#1d0b08', 0.78), theme['color-4']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [list, g] = [snow.value, at.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy] = [size.width / 2, size.height * 0.42];
      paint.setColor(shade);
      canvas.drawOval(Skia.XYWHRect(cx + g.x - R * 0.95, cy + R * 1.42 + Math.max(0, g.y), R * 1.9, R * 0.18), paint);
      canvas.save();
      canvas.translate(cx + g.x, cy + g.y);
      canvas.rotate(Math.max(-14, Math.min(14, g.vx * 0.012)), 0, R * 1.3);
      const poly = (points: [number, number][]) => {
        'worklet';
        const path = Skia.PathBuilder.Make().moveTo(points[0][0] * R, points[0][1] * R);
        for (let i = 1; i < points.length; i++) path.lineTo(points[i][0] * R, points[i][1] * R);
        canvas.drawPath(path.close().build(), paint);
      };
      paint.setColor(woodDark);
      poly([[-0.74, 0.8], [0.74, 0.8], [0.92, 1.46], [-0.92, 1.46]]);
      paint.setColor(wood);
      poly([[-0.72, 0.8], [0.72, 0.8], [0.86, 1.3], [-0.86, 1.3]]);
      canvas.save();
      canvas.clipPath(Skia.PathBuilder.Make().addCircle(0, 0, R).build(), 1, true);
      paint.setColor(sky);
      canvas.drawCircle(0, 0, R, paint);
      paint.setColor(hill);
      canvas.drawCircle(-R * 0.62, R * 0.95, R * 0.85, paint);
      canvas.drawCircle(R * 0.7, R * 1.05, R * 0.85, paint);
      for (const [x, s] of [[-0.56, 1], [0.54, 0.8], [0.72, 1.05]]) {
        const y = ground(x) + 0.03;
        for (let k = 0; k < 3; k++) {
          paint.setColor(k % 2 ? tree : treeDark);
          poly([[x, y - (0.62 - k * 0.13) * s], [x + (0.12 + k * 0.045) * s, y - (0.32 - k * 0.14) * s], [x - (0.12 + k * 0.045) * s, y - (0.32 - k * 0.14) * s]]);
        }
      }
      paint.setColor(wall);
      canvas.drawRect(Skia.XYWHRect(-0.25 * R, 0.08 * R, 0.5 * R, 0.42 * R), paint);
      paint.setColor(roof);
      poly([[-0.34, 0.1], [0, -0.2], [0.34, 0.1]]);
      paint.setColor(door);
      canvas.drawRect(Skia.XYWHRect(0.04 * R, 0.24 * R, 0.13 * R, 0.24 * R), paint);
      paint.setColor(glow);
      canvas.drawRect(Skia.XYWHRect(-0.17 * R, 0.2 * R, 0.13 * R, 0.13 * R), paint);
      paint.setColor(land);
      const hills = Skia.PathBuilder.Make().moveTo(-R, R);
      for (let i = 0; i <= 40; i++) hills.lineTo((-1 + i / 20) * R, ground(-1 + i / 20) * R);
      canvas.drawPath(hills.lineTo(R, R).close().build(), paint);
      paint.setColor(white);
      for (const s of list) canvas.drawCircle(s.x * R, s.y * R, s.r * R, paint);
      canvas.restore();
      // Glass: a rim and two highlights.
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setAlphaf(0.35);
      paint.setStrokeWidth(R * 0.035);
      canvas.drawCircle(0, 0, R * 0.985, paint);
      paint.setAlphaf(0.7);
      paint.setStrokeWidth(R * 0.05);
      const shine = Skia.PathBuilder.Make().moveTo(Math.cos(3.5) * R * 0.84, Math.sin(3.5) * R * 0.84);
      for (let i = 1; i <= 10; i++) shine.lineTo(Math.cos(3.5 + i * 0.07) * R * 0.84, Math.sin(3.5 + i * 0.07) * R * 0.84);
      canvas.drawPath(shine.build(), paint);
      canvas.drawLine(Math.cos(4.42) * R * 0.84, Math.sin(4.42) * R * 0.84, Math.cos(4.46) * R * 0.84, Math.sin(4.46) * R * 0.84, paint);
      canvas.restore();
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Snow globe. Drag to shake it." hint="Shake it" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
