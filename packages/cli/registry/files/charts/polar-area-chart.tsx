/**
 * @title Polar Area Chart
 * @category Parts of a whole
 * @description Equal angles, different reach. Petals bloom from the center one after another.
 * @tags skia, gesture, stagger
 * @keep radius growing with the square root of the value, so area stays honest
 */
import { Circle, Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, useTheme, View, XStack } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, Legend, niceTicks, traceArc, useHidden, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Slice } from './core';

export interface PolarAreaChartProps extends ChartBaseProps {
  data: Slice[];
  /** Number of guide rings. @default 3 */
  rings?: number;
  /** @default true */
  showLegend?: boolean;
}

export function PolarAreaChart({
  data, rings = 3, showLegend = true, height = 260, animated = true, duration = 1100, interactive = true,
  formatValue = formatCompact, onActiveChange, colors, style,
}: PolarAreaChartProps) {
  const theme = useTheme();
  const palette = usePalette(data, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(data.length);
  const n = data.length;
  const visible = n - hidden.size;
  const radius = Math.max(0, Math.min(width, height) / 2 - 6);
  const cx = width / 2;
  const cy = height / 2;
  const ticks = niceTicks(0, Math.max(...data.map((d, i) => (hidden.has(i) ? 0 : d.value))), rings);
  const top = ticks[ticks.length - 1] || 1;

  const reach = useMorph(data.map((d, i) => (hidden.has(i) ? 0 : Math.sqrt(Math.max(0, d.value) / top) * radius)), { animated: animated && width > 0, duration, initial: 0, overshoot: true });
  const sweeps = useMorph(data.map((_, i) => (hidden.has(i) ? 0 : 360 / visible)), { animated, duration: 500, spread: 0 });

  const scrub = useScrub((px, py) => {
    'worklet';
    if (Math.hypot(px - cx, py - cy) > radius + 12) return -1;
    const angle = ((Math.atan2(px - cx, cy - py) * 180) / Math.PI + 360) % 360;
    let at = 0;
    for (let i = 0; i < n; i++) {
      at += sweeps.value[i] ?? 0;
      if (angle <= at) return i;
    }
    return -1;
  }, { enabled: interactive, onActiveChange, axis: 'both' });
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <XStack gap="2" items="center" justify="center" mb="2" h={20}>
        <Text fontSize="3" color="muted">{active ? active.label : 'Touch a petal'}</Text>
        {active ? <Text fontSize="3" fontWeight="600">{formatValue(active.value)}</Text> : null}
      </XStack>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Polar area chart', data.map((d) => ({ label: d.label, value: formatValue(d.value) })))}>
        {width > 0 ? (
          <Canvas style={{ position: 'absolute', inset: 0 }}>
            {ticks.slice(1).map((t) => (
              <Circle key={t} cx={cx} cy={cy} r={Math.sqrt(t / top) * radius} style="stroke" strokeWidth={1} color={theme['border-color']} />
            ))}
            {data.map((d, i) => (
              <Petal key={d.label} i={i} color={palette[i]} surface={theme['background-strong']} {...{ cx, cy, reach, sweeps }} index={scrub.index} presence={scrub.presence} />
            ))}
          </Canvas>
        ) : null}
      </ChartFrame>
      {showLegend ? <Legend items={data.map((d, i) => ({ label: d.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} /> : null}
    </View>
  );
}

function Petal({ i, color, surface, cx, cy, reach, sweeps, index, presence }: {
  i: number; color: string; surface: string; cx: number; cy: number; reach: SharedValue<number[]>; sweeps: SharedValue<number[]>;
  index: SharedValue<number>; presence: SharedValue<number>;
}) {
  const raised = useDerivedValue(() => withSpring(index.value === i ? 1 : 0, spring('snappy')));
  const path = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    let start = 0;
    for (let k = 0; k < i; k++) start += sweeps.value[k] ?? 0;
    const r = reach.value[i] ?? 0;
    traceArc(b, cx, cy, 0, r > 0 ? r + raised.value * 5 : 0, start, sweeps.value[i] ?? 0, 4);
    return b.build();
  });
  const opacity = useDerivedValue(() => 0.9 - presence.value * (1 - Math.min(1, Math.max(0, raised.value))) * 0.55);
  return (
    <>
      <Path path={path} color={color} opacity={opacity} />
      <Path path={path} style="stroke" strokeWidth={2} strokeJoin="round" color={surface} />
    </>
  );
}
