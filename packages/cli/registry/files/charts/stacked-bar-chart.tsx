/**
 * @title Stacked Bar Chart
 * @category Comparison
 * @description Columns or bars split into parts. Segments grow from the baseline in turn, and hiding a series lets the stack close up.
 * @tags skia, gesture, morph
 * @keep the 2px gap between segments, and only the outer end being rounded
 */
import { useMemo } from 'react';
import { Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import {
  axisWidth, ChartFrame, describe, formatCompact, gridPath, Legend, makePlot, nearest, niceTicks, num, Tooltip, traceBar, traceBarH,
  useHidden, useMorph, usePalette, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps, type Row, type Series,
} from './core';

export interface StackedBarChartProps extends ChartBaseProps {
  /** One object per bar. */
  data: Row[];
  /** Key of the category in each row. */
  x: string;
  /** Segments, from the baseline outwards. */
  series: Series[];
  /** `vertical` draws columns, `horizontal` draws bars. @default 'vertical' */
  direction?: 'vertical' | 'horizontal';
  /** Thickest a bar may get. @default 24 */
  maxBarWidth?: number;
  /** Corner radius of the outer end. @default 4 */
  radius?: number;
}

export function StackedBarChart({
  data, x, series, direction = 'vertical', maxBarWidth = 24, radius = 4, height = 260, animated = true, duration = 1000,
  interactive = true, formatValue = formatCompact, onActiveChange, colors, style,
}: StackedBarChartProps) {
  const theme = useTheme();
  const palette = usePalette(series, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(series.length);
  const flat = direction === 'horizontal';

  const totals = data.map((row) => series.reduce((sum, s, i) => sum + (hidden.has(i) ? 0 : num(row, s.key)), 0));
  const ticks = niceTicks(0, Math.max(...totals));
  const names = data.map((r) => String(r[x]));
  const left = axisWidth(flat ? names : ticks.map(formatValue));
  const plot = makePlot(width, height, { left, right: flat ? 14 : 0, bottom: 26 });
  const y = useYScale(ticks, plot);
  const hi = ticks[ticks.length - 1] || 1;
  const length = (v: number) => (v / hi) * (flat ? plot.width : plot.height);
  const slot = (flat ? plot.height : plot.width) / Math.max(1, data.length);
  const bar = Math.min(maxBarWidth, slot * 0.68);
  const centers = useMemo(() => data.map((_, i) => (flat ? plot.top : plot.left) + slot * (i + 0.5)), [data.length, flat, plot.top, plot.left, slot]);

  // Each segment is a start and an end along the bar. A hidden one has no length.
  const running = data.map(() => 0);
  const segments = series.map((s, i) => {
    const starts = running.map(length);
    data.forEach((row, j) => (running[j] += hidden.has(i) ? 0 : num(row, s.key)));
    return { starts, ends: running.map(length) };
  });
  const outer = data.map((row) => series.reduce((last, s, i) => (!hidden.has(i) && num(row, s.key) > 0 ? i : last), -1));

  const scrub = useScrub((px, py) => {
    'worklet';
    return nearest(centers, flat ? py : px);
  }, { enabled: interactive, onActiveChange, axis: flat ? 'both' : 'x' });
  const { index: scrubAt, presence: scrubShown, x: scrubX, y: scrubY } = scrub;
  const cursor = useDerivedValue(() => {
    const i = scrubAt.value >= 0 ? scrubAt.value : nearest(centers, flat ? scrubY.value : scrubX.value);
    const target = flat ? Math.max(plot.left, scrubX.value) : (centers[i] ?? 0) + bar / 2 - 6;
    return scrubShown.value < 0.05 ? target : withSpring(target, spring('quick'));
  });
  const grid = useMemo(() => {
    if (!flat) return gridPath(plot, ticks.map(y));
    const b = Skia.PathBuilder.Make();
    for (const t of ticks) b.moveTo(plot.left + length(t), plot.top).lineTo(plot.left + length(t), plot.bottom);
    return b.build();
  }, [flat, plot.left, plot.right, y, ticks.join()]);
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Stacked bar chart, totals', data.map((_, i) => ({ label: names[i], value: formatValue(totals[i]) })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} />
              {segments.map((seg, i) => (
                <Segments
                  key={series[i].key}
                  {...seg}
                  outer={outer.map((o) => o === i)}
                  offsets={centers.map((c) => c - bar / 2)}
                  base={flat ? plot.left : plot.bottom}
                  color={palette[i]}
                  index={scrub.index}
                  presence={scrub.presence}
                  {...{ flat, bar, radius, animated }}
                  duration={duration + i * 120}
                />
              ))}
            </Canvas>
            {flat ? (
              <>
                <XAxis labels={ticks.map(formatValue)} xs={ticks.map((t) => plot.left + length(t))} top={plot.bottom + 8} slot={plot.width / ticks.length} />
                <YAxis ticks={data.map((_, i) => i)} y={(i) => centers[i]} width={left} format={(i) => names[i]} />
              </>
            ) : (
              <>
                <YAxis ticks={ticks} y={y} width={left} format={formatValue} />
                <XAxis labels={names} xs={centers} top={plot.bottom + 8} slot={slot} active={scrub.active} />
              </>
            )}
            <Tooltip
              x={cursor}
              presence={scrub.presence}
              width={width}
              title={active ? `${active[x]} · ${formatValue(totals[scrub.active])}` : undefined}
              rows={active ? series.map((s, i) => ({ label: s.label, value: formatValue(num(active, s.key)), color: palette[i] })).filter((_, i) => !hidden.has(i)) : []}
            />
          </>
        ) : null}
      </ChartFrame>
      <Legend items={series.map((s, i) => ({ label: s.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} />
    </View>
  );
}

function Segments({ starts, ends, outer, offsets, base, bar, radius, color, flat, index, presence, animated, duration }: {
  starts: number[]; ends: number[]; outer: boolean[]; offsets: number[]; base: number; bar: number; radius: number; color: string; flat: boolean;
  index: SharedValue<number>; presence: SharedValue<number>; animated: boolean; duration: number;
}) {
  const n = starts.length;
  const spans = useMorph([...starts, ...ends], { animated, duration, initial: 0, spread: 0.4 });
  const draw = (edges: number[], only: number) => {
    'worklet';
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < n; i++) {
      if (only >= 0 && i !== only) continue;
      const from = edges[i] ?? 0;
      const to = edges[n + i] ?? 0;
      const size = to - from - (from > 0.5 ? 2 : 0);
      if (size <= 0) continue;
      const foot = from > 0.5 ? from + 2 : from;
      if (flat) traceBarH(b, offsets[i], base + foot, bar, size, outer[i] ? radius : 0.01);
      else traceBar(b, offsets[i], base - foot, bar, size, outer[i] ? radius : 0.01);
    }
    return b.build();
  };
  const all = useDerivedValue(() => draw(spans.value, -1));
  const one = useDerivedValue(() => (index.value >= 0 ? draw(spans.value, index.value) : Skia.PathBuilder.Make().build()));
  const dim = useDerivedValue(() => 1 - presence.value * 0.62);
  return (
    <>
      <Path path={all} color={color} opacity={dim} />
      <Path path={one} color={color} />
    </>
  );
}
