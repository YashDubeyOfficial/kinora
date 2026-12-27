/**
 * @title Gauge Chart
 * @category Progress
 * @description One value on a dial. The needle swings past its mark and settles, and dragging the dial sets the value.
 * @tags skia, gesture, spring
 * @keep the needle's overshoot, and ticks that light up as it passes
 */
import { Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useAnimatedReaction, useDerivedValue, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, formatCompact, traceArc, usePalette, useScrub, useSize, type ChartBaseProps } from './core';

export interface GaugeChartProps extends Omit<ChartBaseProps, 'onActiveChange'> {
  value: number;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** Caption under the value. */
  label?: string;
  /** Makes the dial draggable and reports the new value. */
  onChange?: (value: number) => void;
  /** Number of tick marks. @default 41 */
  ticks?: number;
}

const SWEEP = 240;

export function GaugeChart({ value, min = 0, max = 100, label, onChange, ticks = 41, height = 220, animated = true, interactive = true, formatValue = formatCompact, colors, style }: GaugeChartProps) {
  const theme = useTheme();
  const [color] = usePalette([{}], colors);
  const reduced = useReducedMotion();
  const [{ width }, onLayout] = useSize();
  const r = Math.max(0, Math.min(width / 2, height * 0.62) - 6);
  const cx = width / 2;
  const cy = r + 6;
  const needle = useSharedValue(0);
  const target = (value - min) / (max - min || 1);

  useEffect(() => {
    if (width > 0) needle.value = animated && !reduced ? withSpring(target, spring({ duration: 900, bounce: 0.35 })) : target;
  }, [target, width > 0, animated, reduced]);

  const scrub = useScrub((px, py) => {
    'worklet';
    const deg = (Math.atan2(px - cx, cy - py) * 180) / Math.PI;
    return Math.round(Math.min(1, Math.max(0, (deg + SWEEP / 2) / SWEEP)) * 1000);
  }, { enabled: interactive && !!onChange, axis: 'both' });
  const { index: scrubAt } = scrub;
  useAnimatedReaction(
    () => scrubAt.value,
    (now, before) => {
      if (onChange && now >= 0 && now !== before) scheduleOnRN(onChange, Math.round(min + (now / 1000) * (max - min)));
    },
  );

  const tickPath = (at: number, lit: boolean) => {
    'worklet';
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < ticks; i++) {
      const t = i / (ticks - 1);
      if (lit !== t <= at + 0.001) continue;
      const a = ((t * SWEEP - SWEEP / 2) * Math.PI) / 180;
      const long = i % 5 === 0 ? 16 : 10;
      b.moveTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r).lineTo(cx + Math.sin(a) * (r - long), cy - Math.cos(a) * (r - long));
    }
    return b.build();
  };
  const on = useDerivedValue(() => tickPath(needle.value, true));
  const off = useDerivedValue(() => tickPath(needle.value, false));
  const turn = useDerivedValue(() => [{ rotate: ((needle.value * SWEEP - SWEEP / 2) * Math.PI) / 180 }]);
  const hand = Skia.PathBuilder.Make();
  if (r > 40) traceArc(hand, cx, cy, 0, r - 24, -1.6, 3.2);

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={`${label ?? 'Gauge'} ${formatValue(value)}, from ${formatValue(min)} to ${formatValue(max)}`}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={off} style="stroke" strokeWidth={2.5} strokeCap="round" color={theme['color-5']} />
              <Path path={on} style="stroke" strokeWidth={2.5} strokeCap="round" color={color} />
              <Group origin={{ x: cx, y: cy }} transform={turn}>
                <Path path={hand.build()} color={theme.color} />
              </Group>
              <Circle cx={cx} cy={cy} r={9} color={theme.color} />
              <Circle cx={cx} cy={cy} r={3.5} color={theme['background-strong']} />
            </Canvas>
            <View position="absolute" left={0} right={0} top={cy + r * 0.3} items="center" pointerEvents="none">
              <Text fontFamily="heading" fontSize="8" fontWeight="700">{formatValue(value)}</Text>
              {label ? <Text fontSize="2" color="muted">{label}</Text> : null}
            </View>
          </>
        ) : null}
      </ChartFrame>
    </View>
  );
}
