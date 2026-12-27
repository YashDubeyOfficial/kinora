/**
 * @title Stacked Area Chart
 * @category Trends
 * @description Parts that add up to a total over time. Layers rise from the baseline one after another, and hiding one lets the rest settle.
 * @tags skia, gesture, morph
 * @keep the 2px surface-colored gap between layers, and the stacking order
 */
import { useMemo } from 'react';
import { Group, Path, Rect, rect } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import {
  areaPath, axisWidth, ChartFrame, describe, formatCompact, gridPath, Legend, linePath, makePlot, nearest, niceTicks, num, Tooltip,
  useHidden, useMorph, usePalette, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps, type Curve, type Row, type Series,
} from './core';

export interface StackedAreaChartProps extends ChartBaseProps {
  /** One object per point on the x axis. */
  data: Row[];
  /** Key of the category in each row. */
  x: string;
  /** Layers, from the bottom up. */
  series: Series[];
  /** Shows each layer as a share of the total. @default false */
  percent?: boolean;
  /** @default 'smooth' */
  curve?: Curve;
  /** @default true */
  showGrid?: boolean;
}

export function StackedAreaChart({
  data, x, series, percent = false, curve = 'smooth', showGrid = true, height = 260, animated = true, duration = 1000,
  interactive = true, formatValue = formatCompact, onActiveChange, colors, style,
}: StackedAreaChartProps) {
  const theme = useTheme();
  const palette = usePalette(series, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(series.length);

  const totals = data.map((row) => series.reduce((sum, s, i) => sum + (hidden.has(i) ? 0 : num(row, s.key)), 0));
  const ticks = percent ? [0, 25, 50, 75, 100] : niceTicks(0, Math.max(...totals));
  const format = percent ? (v: number) => `${Math.round(v)}%` : formatValue;
  const yWidth = axisWidth(ticks.map(format));
  const plot = makePlot(width, height, { left: yWidth, right: 8, bottom: 26 });
  const y = useYScale(ticks, plot);
  const step = data.length > 1 ? plot.width / (data.length - 1) : 0;
  const xs = useMemo(() => data.map((_, i) => plot.left + i * step), [data.length, plot.left, step]);

  const running = data.map(() => 0);
  const layers = series.map((s, i) => {
    const bottoms = running.map((v) => y(v));
    data.forEach((row, j) => {
      const value = hidden.has(i) ? 0 : num(row, s.key);
      running[j] += percent ? (value / (totals[j] || 1)) * 100 : value;
    });
    return { bottoms, tops: running.map((v) => y(v)) };
  });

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
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Stacked area chart, totals', data.map((r, i) => ({ label: String(r[x]), value: formatValue(totals[i]) })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {showGrid ? <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} /> : null}
              {layers.map((layer, i) => (
                <Layer
                  key={series[i].key}
                  xs={xs}
                  {...layer}
                  base={plot.bottom}
                  color={palette[i]}
                  surface={theme['background-strong']}
                  curve={curve}
                  animated={animated}
                  duration={duration + i * 140}
                />
              ))}
              <Group opacity={scrub.presence}>
                <Rect rect={crosshair} color={theme.color} opacity={0.5} />
              </Group>
            </Canvas>
            <YAxis ticks={ticks} y={y} width={yWidth} format={format} />
            <XAxis labels={data.map((r) => String(r[x]))} xs={xs} top={plot.bottom + 8} slot={step} active={scrub.active} />
            <Tooltip
              x={cursor}
              presence={scrub.presence}
              width={width}
              title={active ? `${active[x]} · ${formatValue(totals[scrub.active])}` : undefined}
              rows={active ? series.map((s, i) => ({ s, i })).filter(({ i }) => !hidden.has(i)).reverse().map(({ s, i }) => ({ label: s.label, value: formatValue(num(active, s.key)), color: palette[i] })) : []}
            />
          </>
        ) : null}
      </ChartFrame>
      <Legend items={series.map((s, i) => ({ label: s.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} />
    </View>
  );
}

function Layer({ xs, tops, bottoms, base, color, surface, curve, animated, duration }: {
  xs: number[]; tops: number[]; bottoms: number[]; base: number; color: string; surface: string; curve: Curve; animated: boolean; duration: number;
}) {
  const n = xs.length;
  const edges = useMorph([...tops, ...bottoms], { animated, duration, initial: base, spread: 0 });
  const band = useDerivedValue(() => areaPath(xs, edges.value.slice(0, n), edges.value.slice(n), curve));
  const seam = useDerivedValue(() => linePath(xs, edges.value.slice(0, n), curve));
  return (
    <Group>
      <Path path={band} color={color} opacity={0.86} />
      <Path path={seam} style="stroke" strokeWidth={2} color={surface} />
    </Group>
  );
}
