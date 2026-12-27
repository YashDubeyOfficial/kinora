/**
 * @title Candlestick Chart
 * @category Finance
 * @description Open, high, low and close for each period. Candles stretch out of their midpoint, drag to read one, pinch to zoom.
 * @tags skia, gesture, pinch
 * @keep hollow bodies for rising candles so direction never depends on color alone
 */
import { useMemo, useState } from 'react';
import { Path, Rect, rect, Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, View, XStack } from '../design';
import { Canvas } from '../design/skia';
import {
  axisWidth, ChartFrame, describe, formatCompact, gridPath, makePlot, nearest, niceTicks, useMorph, useScrub, useSize, useYScale, XAxis, YAxis,
  type ChartBaseProps,
} from './core';

export interface Candle {
  /** Label on the time axis. */
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface CandlestickChartProps extends ChartBaseProps {
  data: Candle[];
  /** How many candles fit on screen at first. Pinch changes it. @default 28 */
  visible?: number;
  /** Color of rising candles. Defaults to the theme's `good`. */
  upColor?: string;
  /** Color of falling candles. Defaults to the theme's `critical`. */
  downColor?: string;
}

export function CandlestickChart({
  data, visible = 28, upColor, downColor, height = 280, animated = true, duration = 900, interactive = true,
  formatValue = formatCompact, onActiveChange, style,
}: CandlestickChartProps) {
  const theme = useTheme();
  const up = upColor ?? theme.good;
  const down = downColor ?? theme.critical;
  const [{ width }, onLayout] = useSize();
  const [count, setCount] = useState(Math.min(visible, data.length));
  const shown = data.slice(-count);

  const ticks = niceTicks(Math.min(...shown.map((d) => d.low)), Math.max(...shown.map((d) => d.high)));
  const yWidth = axisWidth(ticks.map(formatValue));
  const plot = makePlot(width, height, { left: 0, right: yWidth, bottom: 26 });
  const y = useYScale(ticks, plot);
  const slot = plot.width / Math.max(1, shown.length);
  const body = Math.max(2, Math.min(14, slot * 0.64));
  const centers = useMemo(() => shown.map((_, i) => plot.left + slot * (i + 0.5)), [shown.length, plot.left, slot]);
  const n = shown.length;

  // Every candle grows out of its own midpoint.
  const target = [...shown.map((d) => y(d.open)), ...shown.map((d) => y(d.close)), ...shown.map((d) => y(d.high)), ...shown.map((d) => y(d.low))];
  const mids = shown.map((d) => y((d.open + d.close) / 2));
  const levels = useMorph(target, { animated: animated && width > 0, duration, initial: [...mids, ...mids, ...mids, ...mids] });

  const scrub = useScrub((px) => {
    'worklet';
    return px > plot.right ? -1 : nearest(centers, px);
  }, { enabled: interactive, onActiveChange });
  const { index: scrubAt, x: scrubX, y: scrubY } = scrub;
  const started = useSharedValue(count);
  const pinch = usePinchGesture({
    enabled: interactive,
    onActivate: () => {
      'worklet';
      started.value = count;
    },
    onUpdate: (e) => {
      'worklet';
      const next = Math.round(Math.max(8, Math.min(data.length, started.value / e.scale)));
      if (next !== count) scheduleOnRN(setCount, next);
    },
  });

  const rising = shown.map((d) => d.close >= d.open);
  const draw = (v: number[], want: boolean, part: 'wick' | 'body') => {
    'worklet';
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < n; i++) {
      if (rising[i] !== want) continue;
      const top = Math.min(v[i], v[n + i]);
      const bottom = Math.max(v[i], v[n + i], top + 1);
      if (part === 'body') {
        const inset = want ? 0.75 : 0;
        b.addRect(Skia.XYWHRect(centers[i] - body / 2 + inset, top + inset, body - inset * 2, Math.max(0.5, bottom - top - inset * 2)));
      } else {
        b.moveTo(centers[i], v[2 * n + i]).lineTo(centers[i], top);
        b.moveTo(centers[i], bottom).lineTo(centers[i], v[3 * n + i]);
      }
    }
    return b.build();
  };
  const upWicks = useDerivedValue(() => draw(levels.value, true, 'wick'));
  const upBodies = useDerivedValue(() => draw(levels.value, true, 'body'));
  const downWicks = useDerivedValue(() => draw(levels.value, false, 'wick'));
  const downBodies = useDerivedValue(() => draw(levels.value, false, 'body'));

  const cx = useDerivedValue(() => withSpring(centers[scrubAt.value] ?? centers[nearest(centers, scrubX.value)] ?? 0, spring('quickest')));
  const band = useDerivedValue(() => rect(cx.value - slot / 2, plot.top, slot, plot.height));
  const level = useDerivedValue(() => rect(plot.left, Math.max(plot.top, Math.min(plot.bottom, scrubY.value)) - 0.5, plot.width, 1));
  const grid = useMemo(() => gridPath(plot, ticks.map(y)), [plot.left, plot.right, y, ticks.join()]);

  const focus = shown[scrub.active] ?? shown[shown.length - 1];
  const change = focus ? ((focus.close - focus.open) / focus.open) * 100 : 0;

  const chart = (
    <View style={style}>
      <XStack gap="3" mb="2" flexWrap="wrap">
        {focus
          ? ([['O', focus.open], ['H', focus.high], ['L', focus.low], ['C', focus.close]] as const).map(([k, v]) => (
              <XStack key={k} gap="1">
                <Text fontSize="2" color="muted">{k}</Text>
                <Text fontSize="2" fontWeight="600" fontVariant={['tabular-nums']}>{formatValue(v)}</Text>
              </XStack>
            ))
          : null}
        <Text fontSize="2" fontWeight="600" fontVariant={['tabular-nums']}>
          {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
        </Text>
      </XStack>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Candlestick chart, closing prices', shown.map((d) => ({ label: d.time, value: formatValue(d.close) })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={grid} style="stroke" strokeWidth={1} color={theme['border-color']} opacity={0.7} />
              <Rect rect={band} color={theme['color-4']} opacity={scrub.presence} />
              <Rect rect={level} color={theme['color-8']} opacity={scrub.presence} />
              <Path path={upWicks} style="stroke" strokeWidth={1.5} color={up} />
              <Path path={downWicks} style="stroke" strokeWidth={1.5} color={down} />
              <Path path={upBodies} style="stroke" strokeWidth={1.5} color={up} />
              <Path path={downBodies} color={down} />
            </Canvas>
            <View position="absolute" top={0} bottom={0} left={plot.right} width={yWidth} pointerEvents="none">
              <YAxis ticks={ticks} y={y} width={yWidth} format={formatValue} />
            </View>
            <XAxis labels={shown.map((d) => d.time)} xs={centers} top={plot.bottom + 8} slot={slot} active={scrub.active} />
          </>
        ) : null}
      </ChartFrame>
    </View>
  );
  return <GestureDetector gesture={pinch}>{chart}</GestureDetector>;
}
