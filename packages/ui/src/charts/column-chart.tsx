/**
 * @title Column Chart
 * @category Comparison
 * @description Vertical columns, one series or several side by side. Columns spring up in sequence and the one you touch comes forward.
 * @tags skia, gesture, spring
 * @keep the 24pt cap on column width, the rounded top with a square foot, and the stagger
 */
import { useMemo } from 'react';
import { Group, Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import {
  axisWidth, ChartFrame, describe, formatCompact, gridPath, Legend, makePlot, nearest, niceTicks, num, Tooltip, traceBar,
  useHidden, useMorph, usePalette, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps, type Row, type Series,
} from './core';

export interface ColumnChartProps extends ChartBaseProps {
  /** One object per category. */
  data: Row[];
  /** Key of the category in each row. */
  x: string;
  /** One series, or a few to compare side by side. */
  series: Series[];
  /** Widest a column may get. @default 24 */
  maxBarWidth?: number;
  /** Corner radius at the top of each column. @default 4 */
  radius?: number;
  /** @default true */
  showGrid?: boolean;
  /** @default true */
  showYAxis?: boolean;
}

export function ColumnChart({
  data, x, series, maxBarWidth = 24, radius = 4, showGrid = true, showYAxis = true, height = 240, animated = true, duration = 900,
  interactive = true, formatValue = formatCompact, onActiveChange, colors, style,
}: ColumnChartProps) {
  const theme = useTheme();
  const palette = usePalette(series, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(series.length);
  const shown = series.map((s, i) => ({ ...s, i })).filter((s) => !hidden.has(s.i));

  const values = shown.flatMap((s) => data.map((row) => num(row, s.key)));
  const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values));
  const yWidth = showYAxis ? axisWidth(ticks.map(formatValue)) : 0;
  const plot = makePlot(width, height, { left: yWidth, bottom: 26 });
  const y = useYScale(ticks, plot);
  const slot = plot.width / Math.max(1, data.length);
  const gap = 2;
  const bar = Math.max(1, Math.min(maxBarWidth, (slot * 0.72 - gap * (shown.length - 1)) / shown.length));
  const group = bar * shown.length + gap * (shown.length - 1);
  const centers = useMemo(() => data.map((_, i) => plot.left + slot * (i + 0.5)), [data.length, plot.left, slot]);

  const scrub = useScrub((px) => {
    'worklet';
    return nearest(centers, px);
  }, { enabled: interactive, onActiveChange });
  const { index: scrubAt, presence: scrubShown, x: scrubX } = scrub;
  const cursor = useDerivedValue(() => {
    const target = (centers[scrubAt.value] ?? centers[nearest(centers, scrubX.value)] ?? 0) + group / 2 - 6;
    return scrubShown.value < 0.05 ? target : withSpring(target, spring('quick'));
  });
  const grid = useMemo(() => gridPath(plot, ticks.map(y)), [plot.left, plot.right, y, ticks.join()]);
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <ChartFrame
        height={height}
        onLayout={onLayout}
        scrub={scrub}
        label={shown.map((s) => describe(`${s.label} column chart`, data.map((r) => ({ label: String(r[x]), value: formatValue(num(r, s.key)) })))).join(' ')}
      >
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {showGrid ? <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} /> : null}
              {shown.map((s, k) => (
                <Columns
                  key={s.key}
                  lefts={centers.map((c) => c - group / 2 + k * (bar + gap))}
                  heights={data.map((row) => y(0) - y(num(row, s.key)))}
                  base={y(0)}
                  color={palette[s.i]}
                  {...{ bar, radius, animated, duration }}
                  index={scrub.index}
                  presence={scrub.presence}
                />
              ))}
            </Canvas>
            {showYAxis ? <YAxis ticks={ticks} y={y} width={yWidth} format={formatValue} /> : null}
            <XAxis labels={data.map((r) => String(r[x]))} xs={centers} top={plot.bottom + 8} slot={slot} active={scrub.active} />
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
      {series.length > 1 ? <Legend items={series.map((s, i) => ({ label: s.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} /> : null}
    </View>
  );
}

function Columns({ lefts, heights, base, bar, radius, color, index, presence, animated, duration }: {
  lefts: number[]; heights: number[]; base: number; bar: number; radius: number; color: string;
  index: SharedValue<number>; presence: SharedValue<number>; animated: boolean; duration: number;
}) {
  const current = useMorph(heights, { animated, duration, initial: 0, overshoot: true });
  const all = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < current.value.length; i++) traceBar(b, lefts[i], base, bar, current.value[i], radius);
    return b.build();
  });
  // The touched column is drawn again on top of the dimmed set.
  const one = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const i = index.value;
    if (i >= 0) traceBar(b, lefts[i], base, bar, current.value[i] ?? 0, radius);
    return b.build();
  });
  const dim = useDerivedValue(() => 1 - presence.value * 0.62);
  return (
    <Group>
      <Path path={all} color={color} opacity={dim} />
      <Path path={one} color={color} />
    </Group>
  );
}
