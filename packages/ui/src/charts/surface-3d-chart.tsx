/**
 * @title 3D Surface Chart
 * @category 3D
 * @description A landscape made of your numbers. It rises out of a flat sheet, and one finger orbits it.
 * @tags skia, 3d, gesture, vertices
 * @keep the vertex mesh colored by height, and drawing quads from back to front
 */
import { useEffect, useMemo } from 'react';
import { createPicture, Picture, Skia, VertexMode, BlendMode, type SkPoint } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { spring, useTheme, View, type ThemeKey } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, useEntrance, useMorph, useSize, type ChartBaseProps } from './core';

export interface Surface3DChartProps extends Omit<ChartBaseProps, 'formatValue' | 'onActiveChange'> {
  /** Heights by row, then column. 16 by 16 to 32 by 32 looks best. */
  data: number[][];
  /** Starting angle in degrees. @default 40 */
  rotation?: number;
  /** Starting tilt in degrees, 12 to 80. @default 38 */
  tilt?: number;
  /** Draws the mesh lines. @default true */
  wireframe?: boolean;
  /** Height of the relief, 0 to 2. @default 1 */
  relief?: number;
}

const RAD = Math.PI / 180;

export function Surface3DChart({ data, rotation = 40, tilt = 38, wireframe = true, relief = 1, height = 300, animated = true, duration = 1500, interactive = true, colors, style }: Surface3DChartProps) {
  const theme = useTheme();
  const [{ width }, onLayout] = useSize();
  const nr = data.length;
  const nc = data[0]?.length ?? 0;
  const flat = data.flat();
  const lo = Math.min(...flat);
  const hi = Math.max(...flat);
  const heights = useMorph(flat.map((v) => (v - lo) / (hi - lo || 1)), { animated, duration: duration * 0.6, spread: 0.2 });
  const entrance = useEntrance(width > 0, animated, duration);
  const ramp = useMemo(() => (colors ?? [1, 2, 3, 4, 5, 6, 7].map((i) => theme[`ramp-${i}` as ThemeKey])).map((c) => Skia.Color(c)), [theme, colors]);
  const line = Skia.Color(theme['background-strong']);

  const yaw = useSharedValue(rotation);
  const pitch = useSharedValue(tilt);
  useEffect(() => {
    yaw.value = withSpring(rotation, spring('slow'));
    pitch.value = withSpring(tilt, spring('slow'));
  }, [rotation, tilt]);

  const size = Math.min(width * 0.7, height * 1.05);
  const cx = width / 2;
  const cy = height * 0.6;

  const picture = useDerivedValue(() => {
    const a = yaw.value * RAD;
    const p = pitch.value * RAD;
    const [sin, cos, sp, cp] = [Math.sin(a), Math.cos(a), Math.sin(p), Math.cos(p)];
    const t = entrance.value;
    const points: SkPoint[] = [];
    const tones: number[] = [];
    for (let r = 0; r < nr; r++) {
      for (let c = 0; c < nc; c++) {
        const u = c / (nc - 1) - 0.5;
        const v = r / (nr - 1) - 0.5;
        // The relief spreads out from the middle of the sheet.
        const delay = Math.hypot(u, v) * 0.7;
        const k = Math.min(1, Math.max(0, (t - delay * 0.6) / 0.55));
        const grow = 1 - (1 - k) ** 3;
        const h = (heights.value[r * nc + c] ?? 0) * grow;
        const rx = u * cos - v * sin;
        const rz = u * sin + v * cos;
        const depth = 1 + rz * 0.22;
        points.push({ x: cx + rx * size * depth, y: cy + rz * size * sp * depth - h * size * 0.42 * relief * cp });
        tones.push(h);
      }
    }
    const tone = (h: number) => {
      const s = Math.min(0.9999, Math.max(0, h)) * (ramp.length - 1);
      const i = Math.floor(s);
      const f = s - i;
      const [m, n] = [ramp[i], ramp[Math.min(ramp.length - 1, i + 1)]];
      return Float32Array.of(m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f, m[2] + (n[2] - m[2]) * f, 1);
    };
    // Back to front for the current angle.
    const rowsUp = cos >= 0;
    const colsUp = sin >= 0;
    const positions: SkPoint[] = [];
    const shades: Float32Array[] = [];
    const mesh = Skia.PathBuilder.Make();
    for (let i = 0; i < nr - 1; i++) {
      const r = rowsUp ? i : nr - 2 - i;
      for (let j = 0; j < nc - 1; j++) {
        const c = colsUp ? j : nc - 2 - j;
        const q = [r * nc + c, r * nc + c + 1, (r + 1) * nc + c + 1, (r + 1) * nc + c];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          positions.push(points[q[k]]);
          shades.push(tone(tones[q[k]]));
        }
      }
    }
    if (wireframe) {
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const pt = points[r * nc + c];
        if (c === 0) mesh.moveTo(pt.x, pt.y);
        else mesh.lineTo(pt.x, pt.y);
      }
      for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) {
        const pt = points[r * nc + c];
        if (r === 0) mesh.moveTo(pt.x, pt.y);
        else mesh.lineTo(pt.x, pt.y);
      }
    }
    return createPicture((canvas) => {
      'worklet';
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      canvas.drawVertices(Skia.MakeVertices(VertexMode.Triangles, positions, null, shades, null), BlendMode.Dst, paint);
      if (wireframe) {
        paint.setStyle(1);
        paint.setStrokeWidth(0.75);
        paint.setColor(line);
        paint.setAlphaf(0.55);
        canvas.drawPath(mesh.build(), paint);
      }
    });
  });

  const pan = usePanGesture({
    enabled: interactive,
    activeOffsetX: [-6, 6],
    failOffsetY: [-18, 18],
    onUpdate: (e) => {
      'worklet';
      yaw.value -= e.changeX * 0.45;
      pitch.value = Math.min(80, Math.max(12, pitch.value + e.changeY * 0.3));
    },
    onDeactivate: (e) => {
      'worklet';
      yaw.value = withDecay({ velocity: -e.velocityX * 0.4, deceleration: 0.994 });
    },
  });

  return (
    <View style={style}>
      <GestureDetector gesture={pan}>
        <ChartFrame height={height} onLayout={onLayout} label={`3D surface, ${nr} by ${nc} values from ${lo} to ${hi}`}>
          {width > 0 ? (
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Picture picture={picture} />
            </Canvas>
          ) : null}
        </ChartFrame>
      </GestureDetector>
    </View>
  );
}
