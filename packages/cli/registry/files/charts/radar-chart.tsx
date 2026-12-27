/**
 * @title Radar Chart
 * @category Comparison
 * @description Several measures on spokes. Shapes stretch out from the center, and dragging around the web reads one spoke at a time.
 * @tags skia, gesture, morph
 * @keep one shared scale for every spoke, and selection by angle
 */
import { Circle, Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { alpha, spring, Text, useTheme, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, Legend, niceTicks, num, Tooltip, useHidden, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Row, type Series } from './core';

export interface RadarChartProps extends ChartBaseProps {
  /** One row per spoke. Five to eight spokes read best. */
  data: Row[];
  /** Key of the spoke's name in each row. */
  x: string;
  /** Shapes to draw. Keep it to three. */
  series: Series[];
  /** Value at the rim. Defaults to a round number above the largest value. */
  max?: number;
  /** Straight web lines, or circles. @default 'polygon' */
  grid?: 'polygon' | 'circle';
}

export function RadarChart({
  data, x, series, max, grid = 'polygon', height = 280, animated = true, duration = 1000, interactive = true, formatValue = formatCompact,
  onActiveChange, colors, style,
}: RadarChartProps) {
  const theme = useTheme();
  const palette = usePalette(series, colors);
  const [{ width }, onLayout] = useSize();
  const [hidden, toggle] = useHidden(series.length);
  const n = data.length;
  const radius = Math.max(0, Math.min(width * 0.36, height / 2 - 26));
  const cx = width / 2;
  const cy = height / 2;
  const ticks = niceTicks(0, max ?? Math.max(...series.flatMap((s) => data.map((r) => num(r, s.key)))), 4);
  const top = max ?? ticks[ticks.length - 1];
  const spoke = (i: number): [number, number] => {
    'worklet';
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a), -Math.cos(a)];
  };

  const web = Skia.PathBuilder.Make();
  for (const t of [0.25, 0.5, 0.75, 1]) {
    if (grid === 'circle') web.addCircle(cx, cy, radius * t);
    else
      for (let i = 0; i <= n; i++) {
        const [sx, sy] = spoke(i % n);
        if (i === 0) web.moveTo(cx + sx * radius * t, cy + sy * radius * t);
        else web.lineTo(cx + sx * radius * t, cy + sy * radius * t);
      }
  }
  for (let i = 0; i < n; i++) web.moveTo(cx, cy).lineTo(cx + spoke(i)[0] * radius, cy + spoke(i)[1] * radius);

  const scrub = useScrub((px, py) => {
    'worklet';
    if (Math.hypot(px - cx, py - cy) > radius + 34) return -1;
    const turn = (Math.atan2(px - cx, cy - py) / (Math.PI * 2) + 1) % 1;
    return Math.round(turn * n) % n;
  }, { enabled: interactive, onActiveChange, axis: 'both' });
  const { index: scrubAt } = scrub;
  const ray = useDerivedValue(() => {
    const [sx, sy] = spoke(Math.max(0, scrubAt.value));
    return Skia.PathBuilder.Make().moveTo(cx, cy).lineTo(cx + sx * radius, cy + sy * radius).build();
  });
  const tipX = useDerivedValue(() => cx + spoke(Math.max(0, scrubAt.value))[0] * radius * 0.6);
  const active = scrub.active >= 0 ? data[scrub.active] : undefined;

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={series.map((s) => describe(`${s.label} radar chart`, data.map((r) => ({ label: String(r[x]), value: formatValue(num(r, s.key)) })))).join(' ')}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              <Path path={web.build()} style="stroke" strokeWidth={1} color={theme['border-color']} />
              <Path path={ray} style="stroke" strokeWidth={1.5} color={theme['color-8']} opacity={scrub.presence} />
              {series.map((s, i) => (
                <Shape
                  key={s.key}
                  lengths={data.map((r) => (hidden.has(i) ? 0 : (num(r, s.key) / top) * radius))}
                  {...{ cx, cy, n, animated }}
                  duration={duration + i * 160}
                  visible={!hidden.has(i)}
                  color={palette[i]}
                  surface={theme['background-strong']}
                  index={scrub.index}
                  presence={scrub.presence}
                />
              ))}
            </Canvas>
            {data.map((r, i) => {
              const [sx, sy] = spoke(i);
              return (
                <View
                  key={String(r[x])}
                  position="absolute"
                  top={cy + sy * (radius + 16) - 8}
                  {...(sx > 0.3 ? { left: cx + sx * (radius + 10) } : sx < -0.3 ? { right: width - (cx + sx * (radius + 10)) } : { left: cx + sx * radius - 60, width: 120, items: 'center' as const })}
                  pointerEvents="none"
                >
                  <Text fontSize="1" numberOfLines={1} color={scrub.active === i ? 'color' : 'muted'} fontWeight={scrub.active === i ? '600' : '400'}>
                    {String(r[x])}
                  </Text>
                </View>
              );
            })}
            <Tooltip x={tipX} presence={scrub.presence} width={width} title={active ? String(active[x]) : undefined} rows={active ? series.map((s, i) => ({ label: s.label, value: formatValue(num(active, s.key)), color: palette[i] })).filter((_, i) => !hidden.has(i)) : []} />
          </>
        ) : null}
      </ChartFrame>
      {series.length > 1 ? <Legend items={series.map((s, i) => ({ label: s.label, color: palette[i] }))} hidden={hidden} onToggle={toggle} /> : null}
    </View>
  );
}

function Shape({ lengths, cx, cy, n, color, surface, visible, index, presence, animated, duration }: {
  lengths: number[]; cx: number; cy: number; n: number; color: string; surface: string; visible: boolean;
  index: SharedValue<number>; presence: SharedValue<number>; animated: boolean; duration: number;
}) {
  const reach = useMorph(lengths, { animated, duration, initial: 0, overshoot: true, spread: 0.35 });
  const point = (reaches: number[], i: number): [number, number] => {
    'worklet';
    const a = (i / n) * Math.PI * 2;
    const r = reaches[i] ?? 0;
    return [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
  };
  const path = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < n; i++) {
      const [px, py] = point(reach.value, i);
      if (i === 0) b.moveTo(px, py);
      else b.lineTo(px, py);
    }
    return b.close().build();
  });
  const r = useDerivedValue(() => (visible ? withSpring(index.value >= 0 ? 5 : 0, spring('snappy')) : 0));
  const ring = useDerivedValue(() => (r.value > 0.2 ? r.value + 2 : 0));
  const dotX = useDerivedValue(() => point(reach.value, Math.max(0, index.value))[0]);
  const dotY = useDerivedValue(() => point(reach.value, Math.max(0, index.value))[1]);
  const wash = useDerivedValue(() => 1 - presence.value * 0.4);
  return (
    <>
      <Path path={path} color={alpha(color, 0.16)} opacity={wash} />
      <Path path={path} style="stroke" strokeWidth={2} strokeJoin="round" color={color} opacity={visible ? 1 : 0} />
      <Circle cx={dotX} cy={dotY} r={ring} color={surface} />
      <Circle cx={dotX} cy={dotY} r={r} color={color} />
    </>
  );
}
