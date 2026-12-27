/**
 * @title Sparkline
 * @category Trends
 * @description A word-sized trend. No axes, one accent dot, and a drag that reads values in place.
 * @tags skia, gesture
 * @keep the missing axes, and the single dot on the latest value
 */
import { Circle, Path } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, curveAt, formatCompact, linePath, makePlot, nearest, useEntrance, useMorph, usePalette, useScrub, useSize, type ChartBaseProps } from './core';

export interface SparklineProps extends ChartBaseProps {
  data: number[];
  /** @default 2 */
  strokeWidth?: number;
}

export function Sparkline({ data, strokeWidth = 2, height = 44, animated = true, duration = 800, interactive = true, formatValue = formatCompact, onActiveChange, colors, style }: SparklineProps) {
  const theme = useTheme();
  const [color] = usePalette([{}], colors);
  const [{ width }, onLayout] = useSize();
  const plot = makePlot(width, height, { left: 6, right: 6, top: 6, bottom: 6 });
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const xs = data.map((_, i) => plot.left + (i / Math.max(1, data.length - 1)) * plot.width);
  const ys = useMorph(data.map((v) => plot.bottom - ((v - lo) / (hi - lo || 1)) * plot.height), { animated, spread: 0.2 });
  const entrance = useEntrance(width > 0, animated, duration);
  const scrub = useScrub((px) => {
    'worklet';
    return nearest(xs, px);
  }, { enabled: interactive, onActiveChange });
  const { index: scrubAt } = scrub;
  const path = useDerivedValue(() => linePath(xs, ys.value));
  const end = useDerivedValue(() => 1 - (1 - entrance.value) ** 3);
  const x = useDerivedValue(() => withSpring(xs[scrubAt.value] ?? xs[xs.length - 1] ?? 0, spring('quick')));
  const y = useDerivedValue(() => curveAt(xs, ys.value, x.value));
  const r = useDerivedValue(() => Math.max(0, entrance.value * 5 - 4) * 4);
  const ring = useDerivedValue(() => (r.value > 0 ? r.value + 2 : 0));
  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={`Trend from ${formatValue(data[0])} to ${formatValue(data[data.length - 1])}`}>
        {width > 0 ? (
          <Canvas style={{ position: 'absolute', inset: 0 }}>
            <Path path={path} style="stroke" strokeWidth={strokeWidth} strokeCap="round" strokeJoin="round" color={color} end={end} />
            <Circle cx={x} cy={y} r={ring} color={theme['background-strong']} />
            <Circle cx={x} cy={y} r={r} color={color} />
          </Canvas>
        ) : null}
      </ChartFrame>
    </View>
  );
}
