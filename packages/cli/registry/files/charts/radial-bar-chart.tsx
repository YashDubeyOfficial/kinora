/**
 * @title Radial Bar Chart
 * @category Comparison
 * @description Bars bent around a circle on one shared scale, with names at the starting line.
 * @tags skia, gesture, stagger
 * @keep the 270 degree span, so names have the open quarter to themselves
 */
import { Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, traceArc, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Slice } from './core';

export interface RadialBarChartProps extends ChartBaseProps {
  /** Bars, from the outside in. */
  data: Slice[];
  /** Value of a full 270 degree bar. Defaults to the largest value. */
  max?: number;
  /** Gives every bar its own color. Off, they share the first one. @default false */
  colorful?: boolean;
  /** Space between bars. @default 5 */
  gap?: number;
}

const SPAN = 270;

export function RadialBarChart({
  data, max, colorful = false, gap = 5, height = 260, animated = true, duration = 1200, interactive = true, formatValue = formatCompact,
  onActiveChange, colors, style,
}: RadialBarChartProps) {
  const theme = useTheme();
  const series = usePalette(data, colors);
  const palette = data.map((d, i) => d.color ?? (colorful ? series[i] : series[0]));
  const [{ width }, onLayout] = useSize();
  const outer = Math.max(0, Math.min(width, height) / 2 - 4);
  const cx = width / 2;
  const cy = height / 2;
  const thickness = Math.min(18, (outer * 0.72) / data.length - gap);
  const top = max ?? Math.max(...data.map((d) => d.value), 1);
  const sweeps = useMorph(data.map((d) => (Math.max(0, d.value) / top) * SPAN), { animated: animated && width > 0, duration, initial: 0 });
  const edge = data.map((_, i) => outer - i * (thickness + gap));

  const scrub = useScrub((px, py) => {
    'worklet';
    // The names on the left are part of the target too.
    const d = px < cx && py < cy ? cy - py : Math.hypot(px - cx, py - cy);
    for (let i = 0; i < edge.length; i++) if (d <= edge[i] + gap / 2 && d >= edge[i] - thickness - gap / 2) return i;
    return -1;
  }, { enabled: interactive, onActiveChange, axis: 'both' });

  const track = Skia.PathBuilder.Make();
  for (const r of edge) if (r > thickness) traceArc(track, cx, cy, r - thickness, r, 0, SPAN, 4);

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Radial bar chart', data.map((d) => ({ label: d.label, value: formatValue(d.value) })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={track.build()} color={theme['color-3']} />
              {data.map((d, i) => (
                <Arc key={d.label} {...{ i, cx, cy, thickness, sweeps }} outer={edge[i]} color={palette[i]} index={scrub.index} presence={scrub.presence} />
              ))}
            </Canvas>
            {data.map((d, i) => (
              <View key={d.label} position="absolute" right={width - cx + 8} top={cy - edge[i] + thickness / 2 - 9} flexDirection="row" gap="1.5" pointerEvents="none">
                <Text fontSize="2" color={scrub.active === i ? 'color' : 'muted'} fontWeight={scrub.active === i ? '600' : '400'} numberOfLines={1}>{d.label}</Text>
                <Text fontSize="2" fontWeight="600" fontVariant={['tabular-nums']}>{formatValue(d.value)}</Text>
              </View>
            ))}
          </>
        ) : null}
      </ChartFrame>
    </View>
  );
}

function Arc({ i, cx, cy, outer, thickness, color, sweeps, index, presence }: {
  i: number; cx: number; cy: number; outer: number; thickness: number; color: string;
  sweeps: SharedValue<number[]>; index: SharedValue<number>; presence: SharedValue<number>;
}) {
  const raised = useDerivedValue(() => withSpring(index.value === i ? 1 : 0, spring('snappy')));
  const path = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const grow = raised.value * 1.5;
    traceArc(b, cx, cy, outer - thickness - grow, outer + grow, 0, sweeps.value[i] ?? 0, 4);
    return b.build();
  });
  const opacity = useDerivedValue(() => 1 - presence.value * (1 - Math.min(1, Math.max(0, raised.value))) * 0.6);
  return <Path path={path} color={color} opacity={opacity} />;
}
