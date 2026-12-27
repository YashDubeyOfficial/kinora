/**
 * @title Scatter Chart
 * @category Relationships
 * @description Two measures against each other. Dots pop in from left to right, and your finger snaps to the nearest one.
 * @tags skia, gesture, nearest-point
 * @keep nearest-point selection instead of exact hits, and at most three color groups
 */
import { useMemo } from 'react';
import { Circle, Path, Rect, rect, Skia, type SkPath } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { alpha, spring, Text, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import {
  axisWidth, ChartFrame, describe, formatCompact, gridPath, Legend, makePlot, niceTicks, staggerBack, Tooltip, useEntrance, useMorph,
  usePalette, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps,
} from './core';

export interface ScatterPoint {
  x: number;
  y: number;
  /** Bubble area. Leave it out for equal dots. */
  size?: number;
  /** Name shown in the tooltip. */
  label?: string;
  /** Index into `groups`. @default 0 */
  group?: number;
}

export interface ScatterChartProps extends ChartBaseProps {
  data: ScatterPoint[];
  /** Names of the color groups. Three at most stay easy to tell apart. */
  groups?: { label: string; color?: string }[];
  /** Name of the x measure, used under the axis and in the tooltip. */
  xLabel?: string;
  /** Name of the y measure. */
  yLabel?: string;
  /** Name of the size measure. */
  sizeLabel?: string;
  /** Dot radius, or the largest bubble's radius when points have a `size`. @default 5 */
  radius?: number;
  /** Fill opacity. Lower it when marks overlap. @default 1 */
  fillOpacity?: number;
}

export function ScatterChart({
  data, groups = [{ label: 'All' }], xLabel = 'x', yLabel = 'y', sizeLabel = 'Size', radius = 5, fillOpacity = 1, height = 260,
  animated = true, duration = 900, interactive = true, formatValue = formatCompact, onActiveChange, colors, style,
}: ScatterChartProps) {
  const theme = useTheme();
  const palette = usePalette(groups, colors);
  const [{ width }, onLayout] = useSize();
  const sized = data.some((d) => d.size !== undefined);
  const biggest = Math.max(1, ...data.map((d) => d.size ?? 1));
  const radii = data.map((d) => (sized ? Math.max(4, Math.sqrt((d.size ?? 0) / biggest) * radius) : radius));

  const yTicks = niceTicks(Math.min(...data.map((d) => d.y)), Math.max(...data.map((d) => d.y)));
  const xTicks = niceTicks(Math.min(...data.map((d) => d.x)), Math.max(...data.map((d) => d.x)), 5);
  const yWidth = axisWidth(yTicks.map(formatValue));
  const plot = makePlot(width, height, { left: yWidth, right: 14, top: 12, bottom: 44 });
  const y = useYScale(yTicks, plot);
  const xSpan = xTicks[xTicks.length - 1] - xTicks[0] || 1;
  const x = (v: number) => plot.left + ((v - xTicks[0]) / xSpan) * plot.width;
  const px = data.map((d) => x(d.x));
  const py = data.map((d) => y(d.y));
  const n = data.length;

  const entrance = useEntrance(width > 0, animated, duration);
  const spots = useMorph([...px, ...py, ...radii], { animated, duration: duration * 0.7, spread: 0.2 });
  // Pop order runs left to right, whatever order the data came in.
  const order = useMemo(() => {
    const rank = new Array<number>(n);
    px.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).forEach(([, i], k) => (rank[i] = k));
    return rank;
  }, [px.join()]);

  const scrub = useScrub((fx, fy) => {
    'worklet';
    let best = -1;
    let gap = 44;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(px[i] - fx, py[i] - fy) - radii[i];
      if (d < gap) {
        gap = d;
        best = i;
      }
    }
    return best;
  }, { enabled: interactive, onActiveChange, axis: 'both' });
  const { index: scrubAt, x: scrubX, y: scrubY } = scrub;

  const drawGroup = (at: number[], progress: number, group: number, grow: number) => {
    'worklet';
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < n; i++) {
      if ((data[i].group ?? 0) !== group) continue;
      const r = (at[2 * n + i] ?? 0) * staggerBack(progress, order[i], n, 0.6);
      if (r > 0) b.addCircle(at[i], at[n + i], r + grow);
    }
    return b.build();
  };

  const hx = useDerivedValue(() => (scrubAt.value >= 0 ? withSpring(px[scrubAt.value], spring('quick')) : scrubX.value));
  const hy = useDerivedValue(() => (scrubAt.value >= 0 ? withSpring(py[scrubAt.value], spring('quick')) : scrubY.value));
  const hr = useDerivedValue(() => withSpring(scrubAt.value >= 0 ? radii[scrubAt.value] + 5 : 0, spring('snappy')));
  const vLine = useDerivedValue(() => rect(hx.value - 0.5, hy.value, 1, Math.max(0, plot.bottom - hy.value)));
  const hLine = useDerivedValue(() => rect(plot.left, hy.value - 0.5, Math.max(0, hx.value - plot.left), 1));
  const grid = useMemo(() => gridPath(plot, yTicks.map(y)), [plot.left, plot.right, y, yTicks.join()]);
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe(`Scatter chart of ${yLabel} by ${xLabel}`, data.map((d, i) => ({ label: d.label ?? `Point ${i + 1}`, value: `${formatValue(d.x)}, ${formatValue(d.y)}` })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} />
              <Rect rect={vLine} color={theme['color-8']} opacity={scrub.presence} />
              <Rect rect={hLine} color={theme['color-8']} opacity={scrub.presence} />
              {groups.map((g, i) => (
                <Dots key={g.label} draw={drawGroup} spots={spots} entrance={entrance} group={i} color={palette[i]} surface={theme['background-strong']} opacity={fillOpacity} />
              ))}
              <Circle cx={hx} cy={hy} r={hr} style="stroke" strokeWidth={2} color={theme.color} opacity={scrub.presence} />
            </Canvas>
            <YAxis ticks={yTicks} y={y} width={yWidth} format={formatValue} />
            <XAxis labels={xTicks.map(formatValue)} xs={xTicks.map(x)} top={plot.bottom + 8} slot={plot.width / xTicks.length} />
            <View position="absolute" bottom={0} left={plot.left} right={14} items="center" pointerEvents="none">
              <Text fontSize="1" color="muted">
                {xLabel}
              </Text>
            </View>
            <Tooltip
              x={hx}
              y={hy}
              presence={scrub.presence}
              width={width}
              title={active?.label ?? (active ? groups[active.group ?? 0]?.label : undefined)}
              rows={
                active
                  ? [
                      { label: yLabel, value: formatValue(active.y), color: palette[active.group ?? 0] },
                      { label: xLabel, value: formatValue(active.x), color: alpha('#808080', 0) },
                      ...(active.size === undefined ? [] : [{ label: sizeLabel, value: formatValue(active.size), color: alpha('#808080', 0) }]),
                    ]
                  : []
              }
            />
          </>
        ) : null}
      </ChartFrame>
      {groups.length > 1 ? <Legend items={groups.map((g, i) => ({ label: g.label, color: palette[i] }))} /> : null}
    </View>
  );
}

function Dots({ draw, spots, entrance, group, color, surface, opacity }: {
  draw: (at: number[], progress: number, group: number, grow: number) => SkPath; spots: SharedValue<number[]>; entrance: SharedValue<number>;
  group: number; color: string; surface: string; opacity: number;
}) {
  const ring = useDerivedValue(() => draw(spots.value, entrance.value, group, 1));
  const fill = useDerivedValue(() => draw(spots.value, entrance.value, group, 0));
  return (
    <>
      <Path path={fill} color={color} opacity={opacity} />
      <Path path={ring} style="stroke" strokeWidth={2} color={surface} />
    </>
  );
}
