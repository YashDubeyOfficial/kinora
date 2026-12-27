/**
 * @title Bar Chart
 * @category Comparison
 * @description Horizontal bars for ranked categories with long names. Bars slide out in order and each value rides at its tip.
 * @tags skia, gesture, spring
 * @keep the value label moving with the tip of its bar, and one color for one series
 */
import { StyleSheet, View as RNView } from 'react-native';
import { Path, Skia } from '@shopify/react-native-skia';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { Text, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, makePlot, nearest, traceBarH, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Slice } from './core';

export interface BarChartProps extends Omit<ChartBaseProps, 'height'> {
  /** One bar per entry. Sort them yourself, largest first reads best. */
  data: Slice[];
  /** Height of one row, label included. @default 44 */
  rowHeight?: number;
  /** Thickness of each bar. @default 12 */
  barHeight?: number;
  /** Value of a full-width bar. Defaults to the largest value. */
  max?: number;
  /** Shows an empty track behind each bar. @default true */
  showTrack?: boolean;
}

export function BarChart({
  data, rowHeight = 44, barHeight = 12, max, showTrack = true, animated = true, duration = 900, interactive = true,
  formatValue = formatCompact, onActiveChange, colors, style,
}: BarChartProps) {
  const theme = useTheme();
  const [color] = usePalette([{}], colors);
  const [{ width }, onLayout] = useSize();
  const height = data.length * rowHeight;
  const plot = makePlot(width, height, { top: 0 });
  const top = max ?? Math.max(...data.map((d) => d.value), 1);
  const barY = data.map((_, i) => i * rowHeight + 22);
  const centers = data.map((_, i) => i * rowHeight + rowHeight / 2);
  const widths = useMorph(data.map((d) => (Math.max(0, d.value) / top) * plot.width), { animated, duration, initial: 0 });

  const scrub = useScrub((_, py) => {
    'worklet';
    return nearest(centers, py);
  }, { enabled: interactive, onActiveChange, axis: 'x' });
  const { index: scrubAt, presence: scrubShown } = scrub;

  const track = Skia.PathBuilder.Make();
  if (showTrack) for (const y of barY) track.addRRect(Skia.RRectXY(Skia.XYWHRect(0, y, plot.width, barHeight), 4, 4));
  const bars = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < widths.value.length; i++) traceBarH(b, barY[i], 0, barHeight, widths.value[i]);
    return b.build();
  });
  const touched = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const i = scrubAt.value;
    if (i >= 0) traceBarH(b, barY[i], 0, barHeight, widths.value[i] ?? 0);
    return b.build();
  });
  const dim = useDerivedValue(() => 1 - scrubShown.value * 0.62);

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Bar chart', data.map((d) => ({ label: d.label, value: formatValue(d.value) })))}>
        {width > 0 ? (
          <>
            <Canvas style={StyleSheet.absoluteFill}>
              <Path path={track.build()} color={theme['color-3']} />
              <Path path={bars} color={color} opacity={dim} />
              <Path path={touched} color={color} />
            </Canvas>
            {data.map((d, i) => (
              <RNView key={d.label} pointerEvents="none" style={{ position: 'absolute', top: i * rowHeight, left: 0, right: 0 }}>
                <Text fontSize="3" fontWeight={scrub.active === i ? '600' : '400'} color={scrub.active === i ? 'color' : 'muted'} numberOfLines={1} style={{ maxWidth: plot.width - 64 }}>
                  {d.label}
                </Text>
                <Tip widths={widths} index={i} full={plot.width} after={d.label.length * 7.4 + 12}>
                  {formatValue(d.value)}
                </Tip>
              </RNView>
            ))}
          </>
        ) : null}
      </ChartFrame>
    </View>
  );
}

/** Keeps the value above the end of its bar, held inside the chart. */
function Tip({ widths, index, full, after, children }: { widths: SharedValue<number[]>; index: number; full: number; after: number; children: string }) {
  const w = children.length * 8 + 4;
  // Never slides left of the end of the row's name.
  const least = Math.min(full, after + w);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, (widths.value[index] ?? 0) / 24),
    transform: [{ translateX: Math.max(least, Math.min(full, widths.value[index] ?? 0)) - w }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: w, alignItems: 'flex-end' }, style]}>
      <Text fontSize="3" fontWeight="600" fontVariant={['tabular-nums']}>
        {children}
      </Text>
    </Animated.View>
  );
}
