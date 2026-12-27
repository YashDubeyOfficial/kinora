/**
 * @title 3D Columns Chart
 * @category 3D
 * @description A field of extruded columns you can spin. Drag to orbit, tap a column to read it, let go and it keeps some momentum.
 * @tags skia, 3d, gesture
 * @keep the painter's sort (far columns first), the three shades per column, and the clamp on tilt
 */
import { useEffect, useState } from 'react';
import { createPicture, Picture, Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, spring, Text, useTheme, View, XStack } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, staggerBack, useEntrance, useMorph, usePalette, useSize, type ChartBaseProps } from './core';

export interface Columns3DChartProps extends ChartBaseProps {
  /** Values by row (front to back), then column (left to right). */
  data: number[][];
  /** Names of the rows. */
  rows?: string[];
  /** Names of the columns. */
  columns?: string[];
  /** Starting angle in degrees. @default 35 */
  rotation?: number;
  /** Starting tilt in degrees, 10 to 80. @default 32 */
  tilt?: number;
  /** Column width as a share of its cell. @default 0.68 */
  fill?: number;
}

const RAD = Math.PI / 180;

interface ViewAngle {
  yaw: number;
  pitch: number;
}

export function Columns3DChart({
  data, rows, columns, rotation = 35, tilt = 32, fill = 0.68, height = 300, animated = true, duration = 1300, interactive = true,
  formatValue = formatCompact, onActiveChange, colors, style,
}: Columns3DChartProps) {
  const theme = useTheme();
  const palette = usePalette(data.map(() => ({})), colors);
  const dark = theme.background < '#888888';
  const shades = palette.map((c) => [mix(c, '#ffffff', dark ? 0.12 : 0.22), c, mix(c, '#000000', 0.26)].map((x) => Skia.Color(x)));
  const [{ width }, onLayout] = useSize();
  const [picked, setPicked] = useState(-1);
  const pickedShared = useSharedValue(-1);

  const nr = data.length;
  const nc = Math.max(...data.map((r) => r.length));
  const flat = data.flatMap((r) => Array.from({ length: nc }, (_, c) => r[c] ?? 0));
  const top = Math.max(1, ...flat);
  const values = useMorph(flat.map((v) => v / top), { animated, duration: duration * 0.6, spread: 0.3 });
  const entrance = useEntrance(width > 0, animated, duration);

  const yaw = useSharedValue(rotation - 40);
  const pitch = useSharedValue(tilt);
  useEffect(() => {
    yaw.value = withSpring(rotation, spring({ duration: 1200, bounce: 0.1 }));
    pitch.value = withSpring(tilt, spring('slow'));
  }, [rotation, tilt]);

  const unit = Math.min(width / (Math.hypot(nr, nc) + 0.6), (height * 0.86) / (Math.hypot(nr, nc) * 0.62 + 2.2));
  const lift = unit * 2.9;
  const cx = width / 2;
  const cy = height * 0.64;

  const project = (view: ViewAngle, x: number, y: number, z: number): [number, number] => {
    'worklet';
    const a = view.yaw * RAD;
    const p = view.pitch * RAD;
    const rx = x * Math.cos(a) - z * Math.sin(a);
    const rz = x * Math.sin(a) + z * Math.cos(a);
    return [cx + rx * unit, cy + rz * unit * Math.sin(p) - y * lift * Math.cos(p)];
  };
  // Cells from far to near, so near columns paint over far ones.
  const sorted = (view: ViewAngle) => {
    'worklet';
    const a = view.yaw * RAD;
    const cells: { i: number; d: number }[] = [];
    for (let i = 0; i < nr * nc; i++) {
      const x = (i % nc) - (nc - 1) / 2;
      const z = (nr - 1) / 2 - Math.floor(i / nc);
      cells.push({ i, d: x * Math.sin(a) + z * Math.cos(a) });
    }
    return cells.sort((m, n) => m.d - n.d);
  };
  const corners = (view: ViewAngle, i: number, h: number) => {
    'worklet';
    const x = (i % nc) - (nc - 1) / 2;
    const z = (nr - 1) / 2 - Math.floor(i / nc);
    const f = fill / 2;
    const base: [number, number][] = [[x - f, z - f], [x + f, z - f], [x + f, z + f], [x - f, z + f]];
    return { low: base.map(([bx, bz]) => project(view, bx, 0, bz)), high: base.map(([bx, bz]) => project(view, bx, h, bz)) };
  };
  const heightOf = (share: number, progress: number, i: number) => {
    'worklet';
    return Math.max(0.004, share * staggerBack(progress, (i % nc) + Math.floor(i / nc), nc + nr, 0.55));
  };

  const floorInk = Skia.Color(theme['border-color']);
  const picture = useDerivedValue(() => {
    const focus = pickedShared.value;
    const view = { yaw: yaw.value, pitch: pitch.value };
    const shares = values.value;
    const progress = entrance.value;
    return createPicture((canvas) => {
      'worklet';
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      const poly = (points: [number, number][], color: Float32Array, opacity: number) => {
        const b = Skia.PathBuilder.Make();
        points.forEach(([x, y], k) => (k === 0 ? b.moveTo(x, y) : b.lineTo(x, y)));
        paint.setColor(color);
        paint.setAlphaf(opacity);
        canvas.drawPath(b.close().build(), paint);
      };
      // Floor grid
      paint.setStyle(1);
      paint.setStrokeWidth(1);
      paint.setColor(floorInk);
      for (let c = 0; c <= nc; c++) {
        const [x1, y1] = project(view, c - nc / 2, 0, -nr / 2);
        const [x2, y2] = project(view, c - nc / 2, 0, nr / 2);
        canvas.drawLine(x1, y1, x2, y2, paint);
      }
      for (let r = 0; r <= nr; r++) {
        const [x1, y1] = project(view, -nc / 2, 0, r - nr / 2);
        const [x2, y2] = project(view, nc / 2, 0, r - nr / 2);
        canvas.drawLine(x1, y1, x2, y2, paint);
      }
      paint.setStyle(0);
      for (const { i } of sorted(view)) {
        const { low, high } = corners(view, i, heightOf(shares[i] ?? 0, progress, i));
        const [light, mid, deep] = shades[Math.floor(i / nc) % shades.length];
        const opacity = focus < 0 || focus === i ? 1 : 0.28;
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4;
          // A side shows only when it faces the viewer.
          if (low[n][0] - low[k][0] <= 0) continue;
          poly([low[k], low[n], high[n], high[k]] as [number, number][], k % 2 === 0 ? mid : deep, opacity);
        }
        poly(high as [number, number][], light, opacity);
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
      pitch.value = Math.min(80, Math.max(10, pitch.value + e.changeY * 0.3));
    },
    onDeactivate: (e) => {
      'worklet';
      yaw.value = withDecay({ velocity: -e.velocityX * 0.4, deceleration: 0.994 });
    },
  });
  const publish = (i: number) => {
    setPicked(i);
    onActiveChange?.(i < 0 ? null : i);
  };
  const tap = useTapGesture({
    enabled: interactive,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      let hit = -1;
      // Near columns win, so test the paint order backwards.
      const view = { yaw: yaw.value, pitch: pitch.value };
      const cells = sorted(view);
      for (let k = cells.length - 1; k >= 0 && hit < 0; k--) {
        const { low, high } = corners(view, cells[k].i, heightOf(values.value[cells[k].i] ?? 0, 1, cells[k].i));
        const all = [...low, ...high];
        const xs = all.map((p) => p[0]);
        const ys = all.map((p) => p[1]);
        if (e.x >= Math.min(...xs) && e.x <= Math.max(...xs) && e.y >= Math.min(...ys) - 6 && e.y <= Math.max(...ys)) hit = cells[k].i;
      }
      pickedShared.value = hit === pickedShared.value ? -1 : hit;
      scheduleOnRN(publish, pickedShared.value);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const r = Math.floor(picked / nc);
  const c = picked % nc;

  return (
    <View style={style}>
      <XStack gap="2" items="center" justify="center" h={20}>
        <Text fontSize="3" color="muted">
          {picked < 0 ? 'Drag to turn, tap a column' : [rows?.[r], columns?.[c]].filter(Boolean).join(', ')}
        </Text>
        {picked < 0 ? null : <Text fontSize="3" fontWeight="600">{formatValue(flat[picked])}</Text>}
      </XStack>
      <GestureDetector gesture={gesture}>
        <ChartFrame height={height} onLayout={onLayout} label={describe('3D columns', data.map((row, i) => ({ label: rows?.[i] ?? `Row ${i + 1}`, value: row.map(formatValue).join(' ') })))}>
          {width > 0 ? (
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Picture picture={picture} />
            </Canvas>
          ) : null}
        </ChartFrame>
      </GestureDetector>
      {rows ? (
        <XStack gap="4" justify="center" mt="2" flexWrap="wrap">
          {rows.map((label, i) => (
            <XStack key={label} items="center" gap="1.5">
              <View width={10} height={10} rounded={3} style={{ backgroundColor: palette[i] }} />
              <Text fontSize="2" color="muted">{label}</Text>
            </XStack>
          ))}
        </XStack>
      ) : null}
    </View>
  );
}

