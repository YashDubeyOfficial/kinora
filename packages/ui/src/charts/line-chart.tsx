/**
 * @title Line Chart
 * @category Trends
 * @description Trends over time. The line draws itself in, a marker rides the curve under your finger, and changed data morphs into place.
 * @tags skia, gesture, morph
 * @keep the monotone curve maths, the clip that dims the line after the finger, and the 2px stroke
 */
import { useMemo } from 'react';
import { Circle, Group, LinearGradient, Path, Rect, rect, vec } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import {
  areaPath, axisWidth, ChartFrame, curveAt, describe, formatCompact, gridPath, Legend, linePath, makePlot, nearest, niceTicks, num,
  Tooltip, useEntrance, useHidden, useMorph, usePalette, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps, type Curve, type Plot, type Row, type Series,
} from './core';

export interface LineChartProps extends ChartBaseProps {
  /** One object per point on the x axis. */
  data: Row[];
  /** Key of the category in each row. */
  x: string;
  /** The lines to draw. Tap the legend to hide one. */
  series: Series[];
  /** `smooth` never overshoots the data. @default 'smooth' */
  curve?: Curve;
  /** Fades a gradient from each line down to the baseline. @default false */
  fill?: boolean;
  /** Starts the y axis at zero. @default true */
  zero?: boolean;
  /** @default true */
  showGrid?: boolean;
  /** @default true */
  showXAxis?: boolean;
  /** @default true */
  showYAxis?: boolean;
  /** Shown by default when there are two or more series. */
  showLegend?: boolean;
  /** Width of each line. @default 2 */
  strokeWidth?: number;
}

export function LineChart({
  data, x, series, curve = 'smooth', fill = false, zero = true, showGrid = true, showXAxis = true, showYAxis = true,
  showLegend = series.length > 1, strokeWidth = 2, height = 240, animated = true, duration = 900, interactive = true,
  formatValue = formatCompact, onActiveChange, colors, style,
}: LineChartProps) {
  const theme = useTheme();
  const palette = usePalette(series, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(series.length);
  const shown = series.map((s, i) => ({ ...s, i })).filter((s) => !hidden.has(s.i));

  const values = shown.flatMap((s) => data.map((row) => num(row, s.key)));
  const ticks = niceTicks(zero ? Math.min(0, ...values) : Math.min(...values), Math.max(...values));
  const yWidth = showYAxis ? axisWidth(ticks.map(formatValue)) : 6;
  const plot = makePlot(width, height, { left: yWidth, right: 8, top: 10, bottom: showXAxis ? 26 : 8 });
  const y = useYScale(ticks, plot);
  const step = data.length > 1 ? plot.width / (data.length - 1) : 0;
  const xs = useMemo(() => data.map((_, i) => plot.left + i * step), [data.length, plot.left, step]);

  const ready = width > 0;
  const entrance = useEntrance(ready, animated, duration);
  const scrub = useScrub((px) => {
    'worklet';
    return nearest(xs, px);
  }, { enabled: interactive, onActiveChange });
  const { index: scrubAt, presence: scrubShown, x: scrubX } = scrub;
  const cursor = useDerivedValue(() => {
    const target = xs[scrubAt.value] ?? xs[nearest(xs, scrubX.value)] ?? 0;
    return scrubShown.value < 0.05 ? target : withSpring(target, spring('quick'));
  });
  const crosshair = useDerivedValue(() => rect(cursor.value - 0.5, plot.top, 1, plot.height));
  const grid = useMemo(() => gridPath(plot, ticks.map(y)), [plot.left, plot.right, y, ticks.join()]);
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <ChartFrame
        height={height}
        onLayout={onLayout}
        scrub={scrub}
        label={shown.map((s) => describe(`${s.label} line chart`, data.map((r) => ({ label: String(r[x]), value: formatValue(num(r, s.key)) })))).join(' ')}
      >
        {ready ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {showGrid ? <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} /> : null}
              <Group opacity={scrub.presence}>
                <Rect rect={crosshair} color={theme['color-8']} />
              </Group>
              {shown.map((s) => (
                <SeriesLine
                  key={s.key}
                  xs={xs}
                  ys={data.map((row) => y(num(row, s.key)))}
                  color={palette[s.i]}
                  surface={theme['background-strong']}
                  {...{ plot, curve, fill, strokeWidth, entrance, cursor, animated, duration }}
                  presence={scrub.presence}
                />
              ))}
            </Canvas>
            {showYAxis ? <YAxis ticks={ticks} y={y} width={yWidth} format={formatValue} /> : null}
            {showXAxis ? <XAxis labels={data.map((r) => String(r[x]))} xs={xs} top={plot.bottom + 8} slot={step} active={scrub.active} /> : null}
            <Tooltip
              x={cursor}
              presence={scrub.presence}
              width={width}
              title={active ? String(active[x]) : undefined}
              rows={active ? shown.map((s) => ({ label: s.label, value: formatValue(num(active, s.key)), color: palette[s.i] })) : []}
            />
          </>
        ) : null}
      </ChartFrame>
      {showLegend ? <Legend items={series.map((s, i) => ({ label: s.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} /> : null}
    </View>
  );
}

interface SeriesLineProps {
  xs: number[];
  ys: number[];
  color: string;
  surface: string;
  plot: Plot;
  curve: Curve;
  fill: boolean;
  strokeWidth: number;
  entrance: SharedValue<number>;
  presence: SharedValue<number>;
  cursor: SharedValue<number>;
  animated: boolean;
  duration: number;
}

function SeriesLine({ xs, ys, color, surface, plot, curve, fill, strokeWidth, entrance, presence, cursor, animated, duration }: SeriesLineProps) {
  const current = useMorph(ys, { animated, duration: duration * 0.7, spread: 0.3 });
  const line = useDerivedValue(() => linePath(xs, current.value, curve));
  const area = useDerivedValue(() => areaPath(xs, current.value, plot.bottom, curve));
  const eased = useDerivedValue(() => 1 - (1 - entrance.value) ** 3);
  const reveal = useDerivedValue(() => rect(plot.left - 6, 0, (plot.width + 12) * eased.value, plot.bottom + 6));
  // While a finger is down, the part of the line after it steps back.
  const past = useDerivedValue(() => {
    const full = plot.width + 12;
    const upTo = cursor.value - plot.left + 6;
    return rect(plot.left - 6, 0, full + (upTo - full) * presence.value, plot.bottom + 6);
  });
  const dim = useDerivedValue(() => 1 - presence.value * 0.68);
  const last = xs.length - 1;
  const endY = useDerivedValue(() => current.value[last] ?? 0);
  const endR = useDerivedValue(() => Math.max(0, eased.value * 6 - 5) * 4 * (1 - presence.value));
  const endRing = useDerivedValue(() => (endR.value > 0 ? endR.value + 2 : 0));
  const markY = useDerivedValue(() => curveAt(xs, current.value, cursor.value, curve));
  const markR = useDerivedValue(() => presence.value * 5);
  const ringR = useDerivedValue(() => presence.value * 7);
  const haloR = useDerivedValue(() => presence.value * 14);

  return (
    <Group clip={reveal}>
      {fill ? (
        <Path path={area} opacity={dim}>
          <LinearGradient start={vec(0, plot.top)} end={vec(0, plot.bottom)} colors={[`${color}55`, `${color}00`]} />
        </Path>
      ) : null}
      <Path path={line} style="stroke" strokeWidth={strokeWidth} strokeCap="round" strokeJoin="round" color={color} opacity={dim} />
      <Group clip={past}>
        <Path path={line} style="stroke" strokeWidth={strokeWidth} strokeCap="round" strokeJoin="round" color={color} />
      </Group>
      <Circle cx={xs[last]} cy={endY} r={endRing} color={surface} />
      <Circle cx={xs[last]} cy={endY} r={endR} color={color} />
      <Circle cx={cursor} cy={markY} r={haloR} color={color} opacity={0.18} />
      <Circle cx={cursor} cy={markY} r={ringR} color={surface} />
      <Circle cx={cursor} cy={markY} r={markR} color={color} />
    </Group>
  );
}
