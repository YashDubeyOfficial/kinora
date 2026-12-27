/**
 * @title Progress Ring Chart
 * @category Progress
 * @description Concentric rings that wind up to their goals. A ring past 100% laps itself with a shadow under its tip.
 * @tags skia, gesture, spring
 * @keep the round caps, the lighter track of the same hue, and the overlap shadow past 100%
 */
import { Circle, Group, Path, Shadow, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { alpha, spring, Text, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, Legend, useMorph, usePalette, useScrub, useSize, type ChartBaseProps } from './core';

export interface Ring {
  label: string;
  value: number;
  /** Value of a full circle. */
  goal: number;
  color?: string;
}

export interface ProgressRingChartProps extends Omit<ChartBaseProps, 'formatValue'> {
  /** Rings, from the outside in. */
  data: Ring[];
  /** Thickness of each ring. @default 18 */
  thickness?: number;
  /** Space between rings. @default 4 */
  gap?: number;
  /** @default true */
  showLegend?: boolean;
}

export function ProgressRingChart({
  data, thickness = 18, gap = 4, showLegend = true, height = 220, animated = true, duration = 1400, interactive = true, onActiveChange, colors, style,
}: ProgressRingChartProps) {
  const palette = usePalette(data, colors);
  const [{ width }, onLayout] = useSize();
  const size = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const radii = data.map((_, i) => size / 2 - thickness / 2 - 4 - i * (thickness + gap));
  const progress = useMorph(data.map((d) => d.value / d.goal), { animated: animated && width > 0, duration, initial: 0, spread: 0.3 });

  const scrub = useScrub((px, py) => {
    'worklet';
    const d = Math.hypot(px - cx, py - cy);
    for (let i = 0; i < radii.length; i++) if (Math.abs(d - radii[i]) <= (thickness + gap) / 2) return i;
    return -1;
  }, { enabled: interactive, onActiveChange, axis: 'both' });
  const focus = data[scrub.active] ?? data[0];

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Progress rings', data.map((d) => ({ label: d.label, value: `${Math.round((d.value / d.goal) * 100)}%` })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {data.map((d, i) =>
                radii[i] > thickness / 2 ? <RingArc key={d.label} {...{ i, cx, cy, thickness, progress }} r={radii[i]} color={palette[i]} index={scrub.index} presence={scrub.presence} /> : null,
              )}
            </Canvas>
            {focus && radii[radii.length - 1] > thickness + 26 ? (
              <View position="absolute" inset={0} items="center" justify="center" pointerEvents="none">
                <Text fontFamily="heading" fontSize="7" fontWeight="700">{Math.round((focus.value / focus.goal) * 100)}%</Text>
                <Text fontSize="1" color="muted">{focus.label}</Text>
              </View>
            ) : null}
          </>
        ) : null}
      </ChartFrame>
      {showLegend && data.length > 1 ? (
        <Legend items={data.map((d, i) => ({ label: `${d.label} ${Math.round((d.value / d.goal) * 100)}%`, color: palette[i] }))} />
      ) : null}
    </View>
  );
}

function RingArc({ i, cx, cy, r, thickness, color, progress, index, presence }: {
  i: number; cx: number; cy: number; r: number; thickness: number; color: string;
  progress: SharedValue<number[]>; index: SharedValue<number>; presence: SharedValue<number>;
}) {
  const oval = Skia.XYWHRect(cx - r, cy - r, r * 2, r * 2);
  const raised = useDerivedValue(() => withSpring(index.value === i ? 1 : 0, spring('snappy')));
  const width = useDerivedValue(() => thickness + raised.value * 3);
  const opacity = useDerivedValue(() => 1 - presence.value * (1 - Math.min(1, Math.max(0, raised.value))) * 0.55);
  const arc = useDerivedValue(() => {
    const p = Math.max(0.0001, progress.value[i] ?? 0);
    const b = Skia.PathBuilder.Make();
    // Past a full turn only the last lap is drawn, on top of a closed ring.
    if (p >= 1) b.addArc(oval, -90 + (p - 1) * 360 - 120, 120);
    else b.addArc(oval, -90, p * 360);
    return b.build();
  });
  const full = useDerivedValue(() => ((progress.value[i] ?? 0) >= 1 ? 1 : 0));
  const angle = useDerivedValue(() => ((progress.value[i] ?? 0) * 2 - 0.5) * Math.PI);
  const tipX = useDerivedValue(() => cx + r * Math.cos(angle.value));
  const tipY = useDerivedValue(() => cy + r * Math.sin(angle.value));
  const tipR = useDerivedValue(() => (full.value ? width.value / 2 : 0));
  return (
    <Group opacity={opacity}>
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={thickness} color={alpha(color, 0.18)} />
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={width} color={color} opacity={full} />
      <Circle cx={tipX} cy={tipY} r={tipR} color={color}>
        <Shadow dx={0} dy={0} blur={5} color="rgba(0, 0, 0, 0.45)" />
      </Circle>
      <Path path={arc} style="stroke" strokeWidth={width} strokeCap="round" color={color} />
    </Group>
  );
}
