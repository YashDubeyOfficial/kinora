/**
 * @title Pie Chart
 * @category Parts of a whole
 * @description Slices fan open clockwise. Touch one and it lifts out of the circle while the others step back.
 * @tags skia, gesture, spring
 * @keep the 2px gap between slices, and hit testing by angle so thin slices are easy to touch
 */
import type { ReactNode } from 'react';
import { Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, useTheme, View, XStack } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, Legend, traceArc, useEntrance, useHidden, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Slice } from './core';

export interface PieChartProps extends ChartBaseProps {
  /** Slices, drawn clockwise from the top. Six or fewer reads best. */
  data: Slice[];
  /** Hole size as a share of the radius, 0 to 0.95. @default 0 */
  hole?: number;
  /** Corner radius of each slice. @default 3 */
  corner?: number;
  /** @default true */
  showLegend?: boolean;
  /** Shows the value and share of the touched slice above the chart. @default true */
  showReadout?: boolean;
  /** Drawn in the hole. Receives the touched slice, if any. */
  center?: (active: Slice | undefined, total: number) => ReactNode;
}

export function PieChart({
  data, hole = 0, corner = 3, showLegend = true, showReadout = true, center, height = 240, animated = true, duration = 1000,
  interactive = true, formatValue = formatCompact, onActiveChange, colors, style,
}: PieChartProps) {
  const theme = useTheme();
  const palette = usePalette(data, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(data.length);
  const values = data.map((d, i) => (hidden.has(i) ? 0 : Math.max(0, d.value)));
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const n = data.length;

  const lift = 8;
  const outer = Math.max(0, Math.min(width, height) / 2 - lift);
  const inner = outer * hole;
  const cx = width / 2;
  const cy = height / 2;

  const entrance = useEntrance(width > 0, animated, duration);
  const sweeps = useMorph(values.map((v) => (v / total) * 360), { animated, duration: duration * 0.7, spread: 0 });

  const scrub = useScrub((px, py) => {
    'worklet';
    const d = Math.hypot(px - cx, py - cy);
    if (d > outer + 16 || d < inner - 16) return -1;
    const angle = ((Math.atan2(px - cx, cy - py) * 180) / Math.PI + 360) % 360;
    let at = 0;
    for (let i = 0; i < n; i++) {
      at += sweeps.value[i] ?? 0;
      if (angle <= at) return i;
    }
    return -1;
  }, { enabled: interactive, onActiveChange, axis: 'both' });

  const active = scrub.active >= 0 ? data[scrub.active] : undefined;
  const share = (v: number) => `${((v / total) * 100).toFixed(v / total < 0.1 ? 1 : 0)}%`;

  return (
    <View style={style}>
      {showReadout ? (
        <XStack gap="2" items="center" justify="center" mb="2" h={20}>
          <Text fontSize="3" color="muted">{active ? active.label : 'Total'}</Text>
          <Text fontSize="3" fontWeight="600" fontVariant={['tabular-nums']}>
            {active ? `${formatValue(active.value)} · ${share(active.value)}` : formatValue(total)}
          </Text>
        </XStack>
      ) : null}
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe(hole > 0 ? 'Doughnut chart' : 'Pie chart', data.map((d) => ({ label: d.label, value: `${formatValue(d.value)}, ${share(d.value)}` })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {data.map((d, i) => (
                <Wedge key={d.label} i={i} color={palette[i]} surface={theme['background-strong']} {...{ cx, cy, inner, outer, corner, lift, sweeps, entrance }} index={scrub.index} presence={scrub.presence} />
              ))}
            </Canvas>
            {center ? (
              <View position="absolute" inset={0} items="center" justify="center" pointerEvents="none">
                {center(active, total)}
              </View>
            ) : null}
          </>
        ) : null}
      </ChartFrame>
      {showLegend ? <Legend items={data.map((d, i) => ({ label: d.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} /> : null}
    </View>
  );
}

function Wedge({ i, color, surface, cx, cy, inner, outer, corner, lift, sweeps, entrance, index, presence }: {
  i: number; color: string; surface: string; cx: number; cy: number; inner: number; outer: number; corner: number; lift: number;
  sweeps: SharedValue<number[]>; entrance: SharedValue<number>; index: SharedValue<number>; presence: SharedValue<number>;
}) {
  const raised = useDerivedValue(() => withSpring(index.value === i ? 1 : 0, spring('snappy')));
  const path = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const open = 1 - (1 - entrance.value) ** 4;
    let start = 0;
    for (let k = 0; k < i; k++) start += sweeps.value[k] ?? 0;
    const sweep = (sweeps.value[i] ?? 0) * open;
    traceArc(b, cx, cy, inner * (0.7 + 0.3 * open), outer * (0.7 + 0.3 * open) + raised.value * lift, start * open - (1 - open) * 60, sweep, corner);
    return b.build();
  });
  const opacity = useDerivedValue(() => 1 - presence.value * (1 - Math.min(1, Math.max(0, raised.value))) * 0.6);
  return (
    <>
      <Path path={path} color={color} opacity={opacity} />
      <Path path={path} style="stroke" strokeWidth={2} strokeJoin="round" color={surface} />
    </>
  );
}
