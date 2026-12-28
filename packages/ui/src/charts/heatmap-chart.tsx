/**
 * @title Heatmap Chart
 * @category Relationships
 * @description A grid where color carries the value. Cells ripple in from one corner, and dragging across them reads each one.
 * @tags skia, gesture, stagger
 * @keep one hue from light to dark, and the diagonal ripple
 */
import { Group, Path, RoundedRect, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, useTheme, View, XStack, type ThemeKey } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, Tooltip, useEntrance, useScrub, useSize, type ChartBaseProps } from './core';

export interface HeatmapChartProps extends Omit<ChartBaseProps, 'height'> {
  /** Values by row, then column. */
  data: number[][];
  /** Names of the rows, shown on the left. */
  rows?: string[];
  /** Names of the columns, shown underneath. */
  columns?: string[];
  /** Space between cells. @default 3 */
  gap?: number;
  /** Corner radius of each cell. @default 4 */
  radius?: number;
  /** Tallest a cell may get. Cells are square until then. @default 34 */
  maxCell?: number;
  /** Shows the light to dark key. @default true */
  showScale?: boolean;
}

export function HeatmapChart({
  data, rows, columns, gap = 3, radius = 4, maxCell = 34, showScale = true, animated = true, duration = 1100, interactive = true,
  formatValue = formatCompact, onActiveChange, colors, style,
}: HeatmapChartProps) {
  const theme = useTheme();
  const ramp = colors ?? [1, 2, 3, 4, 5, 6, 7].map((i) => theme[`ramp-${i}` as ThemeKey]);
  const [{ width }, onLayout] = useSize();
  const nRows = data.length;
  const nCols = Math.max(...data.map((r) => r.length));
  const left = rows ? Math.max(...rows.map((r) => r.length)) * 6.6 + 10 : 0;
  const cw = Math.max(1, (width - left - gap * (nCols - 1)) / nCols);
  const ch = Math.min(maxCell, cw);
  const gridHeight = nRows * ch + (nRows - 1) * gap;
  const height = Math.max(1, gridHeight) + (columns ? 24 : 0);

  const flat = data.flat();
  const lo = Math.min(...flat);
  const hi = Math.max(...flat);
  const stepOf = (v: number) => Math.min(ramp.length - 1, Math.floor(((v - lo) / (hi - lo || 1)) * ramp.length));
  const buckets: number[][] = ramp.map(() => []);
  data.forEach((row, r) => row.forEach((v, c) => buckets[stepOf(v)].push(r, c)));

  const entrance = useEntrance(width > 0, animated, duration);
  const scrub = useScrub((px, py) => {
    'worklet';
    const c = Math.floor((px - left) / (cw + gap));
    const r = Math.floor(py / (ch + gap));
    return c < 0 || c >= nCols || r < 0 || r >= nRows ? -1 : r * nCols + c;
  }, { enabled: interactive, onActiveChange, axis: 'both' });
  const { index: scrubAt } = scrub;

  const sx = useDerivedValue(() => withSpring(left + (Math.max(0, scrubAt.value) % nCols) * (cw + gap), spring('quickest')));
  const sy = useDerivedValue(() => withSpring(Math.floor(Math.max(0, scrubAt.value) / nCols) * (ch + gap), spring('quickest')));
  const tipX = useDerivedValue(() => sx.value + cw / 2);
  const ar = Math.floor(scrub.active / nCols);
  const ac = scrub.active % nCols;
  const value = scrub.active >= 0 ? data[ar]?.[ac] : undefined;

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Heatmap', data.map((r, i) => ({ label: rows?.[i] ?? `Row ${i + 1}`, value: `total ${formatValue(r.reduce((a, b) => a + b, 0))}` })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {buckets.map((cells, i) => (
                <Cells key={i} {...{ cells, left, cw, ch, gap, radius, entrance }} color={ramp[i]} span={nRows + nCols} />
              ))}
              <Group opacity={scrub.presence}>
                <RoundedRect x={sx} y={sy} width={cw} height={ch} r={radius} style="stroke" strokeWidth={2} color={theme.color} />
              </Group>
            </Canvas>
            {rows?.map((label, r) => (
              <View key={label} position="absolute" left={0} top={r * (ch + gap) + ch / 2 - 8} pointerEvents="none">
                <Text fontSize="1" color={ar === r ? 'color' : 'muted'}>{label}</Text>
              </View>
            ))}
            {columns?.map((label, c) =>
              c % Math.max(1, Math.ceil((label.length * 6.6 + 6) / (cw + gap))) === 0 ? (
                <View key={`${label}-${c}`} position="absolute" left={left + c * (cw + gap) + cw / 2 - 30} width={60} items="center" top={gridHeight + 7} pointerEvents="none">
                  <Text fontSize="1" color={ac === c && scrub.active >= 0 ? 'color' : 'muted'}>{label}</Text>
                </View>
              ) : null,
            )}
            <Tooltip x={tipX} y={sy} presence={scrub.presence} width={width} rows={value === undefined ? [] : [{ label: [rows?.[ar], columns?.[ac]].filter(Boolean).join(', '), value: formatValue(value), color: ramp[stepOf(value)] }]} />
          </>
        ) : null}
      </ChartFrame>
      {showScale ? (
        <XStack items="center" gap="1.5" mt="3" justify="flex-end">
          <Text fontSize="1" color="muted">{formatValue(lo)}</Text>
          {ramp.map((c) => (
            <View key={c} width={12} height={12} rounded={3} style={{ backgroundColor: c }} />
          ))}
          <Text fontSize="1" color="muted">{formatValue(hi)}</Text>
        </XStack>
      ) : null}
    </View>
  );
}

function Cells({ cells, left, cw, ch, gap, radius, color, span, entrance }: {
  cells: number[]; left: number; cw: number; ch: number; gap: number; radius: number; color: string; span: number; entrance: SharedValue<number>;
}) {
  const path = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    for (let k = 0; k < cells.length; k += 2) {
      const r = cells[k];
      const c = cells[k + 1];
      const t = Math.min(1, Math.max(0, (entrance.value * 1.6 - ((r + c) / span) * 1.1) / 0.5));
      const s = 1 - (1 - t) ** 3;
      if (s <= 0) continue;
      const w = cw * s;
      const h = ch * s;
      b.addRRect(Skia.RRectXY(Skia.XYWHRect(left + c * (cw + gap) + (cw - w) / 2, r * (ch + gap) + (ch - h) / 2, w, h), radius * s, radius * s));
    }
    return b.build();
  });
  return <Path path={path} color={color} />;
}
