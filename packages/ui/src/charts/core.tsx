/**
 * What every chart shares: scales, curves, morphing values, touch, axes and
 * the tooltip. Copied along with any chart you add.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View as RNView, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Skia, type SkPath, type SkPathBuilder } from '@shopify/react-native-skia';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { spring, Text, useSeriesColors, useTheme, XStack, YStack } from '../design';

// ─── Props every chart takes ────────────────────────────────────────────────

export interface ChartBaseProps {
  /** Height in points, axis labels included. @default 240 */
  height?: number;
  /** Plays the entrance, and morphs marks when the data changes. @default true */
  animated?: boolean;
  /** Length of the entrance in milliseconds. @default 900 */
  duration?: number;
  /** Turns touch, drag and hover on. @default true */
  interactive?: boolean;
  /** Formats values on axes, labels and tooltips. */
  formatValue?: (value: number) => string;
  /** Called with the index under the finger, and with `null` when it leaves. */
  onActiveChange?: (index: number | null) => void;
  /** Series colors, in order. Defaults to the theme's `chart-1` to `chart-8`. */
  colors?: string[];
  style?: StyleProp<ViewStyle>;
}

/** One row of a cartesian chart: a category plus a number per series. */
export type Row = Record<string, string | number>;

export interface Series {
  /** Key of the value in each row. */
  key: string;
  /** Name in the legend and tooltip. */
  label: string;
  color?: string;
}

/** One slice, ring or tile. */
export interface Slice {
  label: string;
  value: number;
  color?: string;
}

// ─── Numbers ────────────────────────────────────────────────────────────────

/** 1284 becomes `1,284`, 12900 becomes `12.9K`. */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const unit = abs >= 1e9 ? [1e9, 'B'] : abs >= 1e6 ? [1e6, 'M'] : abs >= 1e4 ? [1e3, 'K'] : null;
  if (unit) return `${+(value / (unit[0] as number)).toFixed(1)}${unit[1]}`;
  const [whole, part] = String(+value.toFixed(2)).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (part ? `.${part}` : '');
}

/** Clean tick values covering `min` to `max`, for example 0, 50, 100, 150. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) max = min + 1;
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v < max + step * 0.999; v += step) ticks.push(+v.toPrecision(12));
  return ticks;
}

export const num = (row: Row, key: string) => Number(row[key] ?? 0);

/** Colors for a chart: explicit ones first, then the prop, then the theme. */
export function usePalette(items: { color?: string }[], colors?: string[]): string[] {
  const theme = useSeriesColors();
  const source = colors ?? theme;
  return items.map((item, i) => item.color ?? source[i % source.length]);
}

// ─── Layout ─────────────────────────────────────────────────────────────────

export function useSize(): [{ width: number; height: number }, (e: LayoutChangeEvent) => void] {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (Math.abs(s.width - width) < 0.5 && Math.abs(s.height - height) < 0.5 ? s : { width, height }));
  }, []);
  return [size, onLayout];
}

export interface Plot {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export function makePlot(width: number, height: number, inset: { left?: number; right?: number; top?: number; bottom?: number }): Plot {
  const left = inset.left ?? 0;
  const top = inset.top ?? 10;
  const right = Math.max(left + 1, width - (inset.right ?? 0));
  const bottom = Math.max(top + 1, height - (inset.bottom ?? 0));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/** Rough width of the widest axis label, so the plot starts just after it. */
export const axisWidth = (labels: string[]) => Math.max(...labels.map((l) => l.length)) * 6.6 + 12;

// ─── Motion ─────────────────────────────────────────────────────────────────

/** Ease-out for one item of a staggered group. */
export function stagger(p: number, i: number, n: number, spread = 0.5): number {
  'worklet';
  const start = n > 1 ? (i / (n - 1)) * spread : 0;
  const t = Math.min(1, Math.max(0, (p - start) / (1 - spread || 1)));
  return 1 - (1 - t) ** 4;
}

/** Same as `stagger`, but it overshoots a little before it settles. */
export function staggerBack(p: number, i: number, n: number, spread = 0.5): number {
  'worklet';
  const start = n > 1 ? (i / (n - 1)) * spread : 0;
  const t = Math.min(1, Math.max(0, (p - start) / (1 - spread || 1)));
  const c = 1.4;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

/** Runs 0 to 1 once on mount. Jumps to 1 when motion is off or reduced. */
export function useEntrance(ready: boolean, animated = true, duration = 900, delay = 0): SharedValue<number> {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!ready) return;
    progress.value = animated && !reduced ? withDelay(delay, withTiming(1, { duration, easing: Easing.linear })) : 1;
  }, [ready, animated, reduced, duration, delay, progress]);
  return progress;
}

interface MorphOptions {
  animated?: boolean;
  duration?: number;
  /** Where values start on first render. Leave out to start in place. */
  initial?: number | number[];
  /** Share of the duration used to stagger items, 0 to 0.9. */
  spread?: number;
  overshoot?: boolean;
}

/**
 * Animates a whole list of numbers on the UI thread. When `target` changes, each
 * value moves from where it is now, so an interrupted morph never jumps.
 */
export function useMorph(target: number[], { animated = true, duration = 900, initial, spread = 0.5, overshoot = false }: MorphOptions = {}) {
  const reduced = useReducedMotion();
  const start = initial === undefined ? target : Array.isArray(initial) ? initial : target.map(() => initial);
  const from = useSharedValue<number[]>(start);
  const to = useSharedValue<number[]>(start);
  const progress = useSharedValue(1);
  const fallback = Array.isArray(initial) ? 0 : (initial ?? 0);

  const current = useDerivedValue(() => {
    const n = to.value.length;
    const p = progress.value;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const a = from.value[i] ?? fallback;
      const t = p >= 1 ? 1 : overshoot ? staggerBack(p, i, n, spread) : stagger(p, i, n, spread);
      out[i] = a + (to.value[i] - a) * t;
    }
    return out;
  });

  const key = target.map((v) => +v.toFixed(2)).join();
  useEffect(() => {
    const still = !animated || reduced;
    scheduleOnUI(() => {
      'worklet';
      from.value = current.value.slice();
      to.value = target;
      progress.value = 0;
      progress.value = still ? 1 : withTiming(1, { duration, easing: Easing.linear });
    });
    // `key` stands in for `target`, which is a new array on every render.
  }, [key, animated, reduced]);

  return current;
}

// ─── Curves ─────────────────────────────────────────────────────────────────

export type Curve = 'smooth' | 'linear' | 'step';

/** Monotone tangents: the curve never rises above or dips below its points. */
function tangents(xs: number[], ys: number[]): number[] {
  'worklet';
  const n = xs.length;
  if (n < 2) return [0];
  const d = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i] || 1);
  const m = new Array<number>(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return m;
}

/** Adds the curve to a builder. `join` continues from the current point. */
export function traceCurve(b: SkPathBuilder, xs: number[], ys: number[], curve: Curve = 'smooth', join = false) {
  'worklet';
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return;
  if (join) b.lineTo(xs[0], ys[0]);
  else b.moveTo(xs[0], ys[0]);
  const m = curve === 'smooth' ? tangents(xs, ys) : [];
  for (let i = 1; i < n; i++) {
    if (curve === 'linear') b.lineTo(xs[i], ys[i]);
    else if (curve === 'step') {
      const mid = (xs[i - 1] + xs[i]) / 2;
      b.lineTo(mid, ys[i - 1]);
      b.lineTo(mid, ys[i]);
      b.lineTo(xs[i], ys[i]);
    } else {
      const h = (xs[i] - xs[i - 1]) / 3;
      b.cubicTo(xs[i - 1] + h, ys[i - 1] + m[i - 1] * h, xs[i] - h, ys[i] - m[i] * h, xs[i], ys[i]);
    }
  }
}

export function linePath(xs: number[], ys: number[], curve: Curve = 'smooth'): SkPath {
  'worklet';
  const b = Skia.PathBuilder.Make();
  traceCurve(b, xs, ys, curve);
  return b.build();
}

/** The band between two curves. Pass a flat `base` for a plain area. */
export function areaPath(xs: number[], ys: number[], base: number[] | number, curve: Curve = 'smooth'): SkPath {
  'worklet';
  const b = Skia.PathBuilder.Make();
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return b.build();
  traceCurve(b, xs, ys, curve);
  if (typeof base === 'number') {
    b.lineTo(xs[n - 1], base);
    b.lineTo(xs[0], base);
  } else {
    traceCurve(b, xs.slice(0, n).reverse(), base.slice(0, n).reverse(), curve, true);
  }
  b.close();
  return b.build();
}

/** Height of the curve at `x`, so a marker can ride along the line. */
export function curveAt(xs: number[], ys: number[], x: number, curve: Curve = 'smooth'): number {
  'worklet';
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return 0;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const t = (x - xs[i]) / h;
  if (curve === 'linear') return ys[i] + (ys[i + 1] - ys[i]) * t;
  if (curve === 'step') return t < 0.5 ? ys[i] : ys[i + 1];
  const m = tangents(xs, ys);
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
}

/** Bar with a rounded end and a square foot. `h` may be negative for bars that go down. */
export function traceBar(b: SkPathBuilder, x: number, base: number, w: number, h: number, radius = 4) {
  'worklet';
  if (Math.abs(h) < 0.01 || w <= 0) return;
  const r = Math.min(radius, w / 2, Math.abs(h));
  const dir = h > 0 ? 1 : -1;
  const top = base - h;
  b.moveTo(x, base);
  b.lineTo(x, top + r * dir);
  b.quadTo(x, top, x + r, top);
  b.lineTo(x + w - r, top);
  b.quadTo(x + w, top, x + w, top + r * dir);
  b.lineTo(x + w, base);
  b.close();
}

/** The same bar lying down, growing right from `base`. */
export function traceBarH(b: SkPathBuilder, y: number, base: number, h: number, w: number, radius = 4) {
  'worklet';
  if (Math.abs(w) < 0.01 || h <= 0) return;
  const r = Math.min(radius, h / 2, Math.abs(w));
  const dir = w > 0 ? 1 : -1;
  const end = base + w;
  b.moveTo(base, y);
  b.lineTo(end - r * dir, y);
  b.quadTo(end, y, end, y + r);
  b.lineTo(end, y + h - r);
  b.quadTo(end, y + h, end - r * dir, y + h);
  b.lineTo(base, y + h);
  b.close();
}

const RAD = Math.PI / 180;

/** Ring segment between two angles in degrees, 0 at twelve o'clock, with rounded corners. */
export function traceArc(b: SkPathBuilder, cx: number, cy: number, inner: number, outer: number, start: number, sweep: number, corner = 0) {
  'worklet';
  if (sweep <= 0.01 || outer <= inner) return;
  const span = Math.min(sweep, 359.99);
  const at = (r: number, deg: number): [number, number] => [cx + r * Math.sin(deg * RAD), cy - r * Math.cos(deg * RAD)];
  const c = Math.max(0, Math.min(corner, (outer - inner) / 2, (outer * span * RAD) / 2.2, inner > 0 ? (inner * span * RAD) / 2.2 : corner));
  const oa = c > 0 ? (c / outer) / RAD : 0;
  const oval = (r: number) => Skia.XYWHRect(cx - r, cy - r, r * 2, r * 2);
  const [sx, sy] = at(outer - c, start);
  b.moveTo(sx, sy);
  if (c > 0) b.quadTo(...at(outer, start), ...at(outer, start + oa));
  b.arcToOval(oval(outer), start - 90 + oa, span - oa * 2, false);
  if (c > 0) b.quadTo(...at(outer, start + span), ...at(outer - c, start + span));
  if (inner <= 0.5) {
    b.lineTo(cx, cy);
  } else {
    const ia = c > 0 ? (c / inner) / RAD : 0;
    b.lineTo(...at(inner + c, start + span));
    if (c > 0) b.quadTo(...at(inner, start + span), ...at(inner, start + span - ia));
    b.arcToOval(oval(inner), start - 90 + span - ia, -(span - ia * 2), false);
    if (c > 0) b.quadTo(...at(inner, start), ...at(inner + c, start));
  }
  b.close();
}

// ─── Touch ──────────────────────────────────────────────────────────────────

export interface Scrub {
  gesture: ReturnType<typeof useSimultaneousGestures>;
  /** Index under the finger, or -1. */
  index: SharedValue<number>;
  /** The same index as React state. It changes only when the index does. */
  active: number;
  /** Fades 0 to 1 while something is selected. */
  presence: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
}

interface ScrubOptions {
  enabled?: boolean;
  onActiveChange?: (index: number | null) => void;
  /** Direction that belongs to the chart. The other one stays with the page scroll. */
  axis?: 'x' | 'y' | 'both';
}

/**
 * Drag, tap and hover for a chart. `locate` is a worklet that turns a point into
 * an index. A drag selects while the finger is down, and a tap keeps the selection.
 */
export function useScrub(locate: (x: number, y: number) => number, { enabled = true, onActiveChange, axis = 'x' }: ScrubOptions = {}): Scrub {
  const index = useSharedValue(-1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const [active, setActive] = useState(-1);
  const presence = useDerivedValue<number>(() => withTiming(index.value >= 0 ? 1 : 0, { duration: 180 }));

  const move = (px: number, py: number) => {
    'worklet';
    x.value = px;
    y.value = py;
    index.value = locate(px, py);
  };
  // What a tap left selected. Hover selects too, so a click must not undo it.
  const kept = useSharedValue(-1);
  const leave = () => {
    'worklet';
    index.value = -1;
    kept.value = -1;
  };

  const pan = usePanGesture({
    enabled,
    activeOffsetX: axis === 'x' ? [-6, 6] : undefined,
    failOffsetY: axis === 'x' ? [-14, 14] : undefined,
    activeOffsetY: axis === 'y' ? [-6, 6] : undefined,
    minDistance: axis === 'both' ? 2 : undefined,
    onActivate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onDeactivate: () => {
      'worklet';
      leave();
    },
  });
  const tap = useTapGesture({
    enabled,
    maxDuration: 400,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      const next = locate(e.x, e.y);
      if (next === kept.value) return leave();
      move(e.x, e.y);
      kept.value = next;
    },
  });
  const hover = useHoverGesture({
    enabled,
    onActivate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onDeactivate: () => {
      'worklet';
      leave();
    },
  });

  const publish = useCallback(
    (next: number) => {
      setActive(next);
      onActiveChange?.(next < 0 ? null : next);
    },
    [onActiveChange],
  );
  useAnimatedReaction(
    () => index.value,
    (next, previous) => {
      if (previous !== null && next !== previous) scheduleOnRN(publish, next);
    },
  );

  return { gesture: useSimultaneousGestures(pan, tap, hover), index, active, presence, x, y };
}

/** Index of the closest value in a sorted list. */
export function nearest(xs: number[], x: number): number {
  'worklet';
  let best = -1;
  let gap = Number.POSITIVE_INFINITY;
  for (let i = 0; i < xs.length; i++) {
    const d = Math.abs(xs[i] - x);
    if (d < gap) {
      gap = d;
      best = i;
    }
  }
  return best;
}

// ─── Chart furniture ────────────────────────────────────────────────────────

/** Measures itself, then draws `children` and puts the gesture layer on top. */
export function ChartFrame({ height, style, scrub, onLayout, label, children }: {
  height: number;
  style?: StyleProp<ViewStyle>;
  scrub?: Scrub;
  onLayout: (e: LayoutChangeEvent) => void;
  /** Spoken summary for screen readers. */
  label: string;
  children?: ReactNode;
}) {
  const body = (
    <RNView accessible accessibilityRole="image" accessibilityLabel={label} onLayout={onLayout} style={[{ height, width: '100%' }, style]}>
      {children}
    </RNView>
  );
  return scrub ? <GestureDetector gesture={scrub.gesture}>{body}</GestureDetector> : body;
}

/** "Revenue by month. Jan 120, Feb 180." Used as the accessibility label. */
export function describe(kind: string, items: { label: string; value: string }[]): string {
  const shown = items.slice(0, 12).map((i) => `${i.label} ${i.value}`);
  return `${kind}. ${shown.join(', ')}${items.length > 12 ? `, and ${items.length - 12} more` : ''}.`;
}

export function YAxis({ ticks, y, width, format }: { ticks: number[]; y: (v: number) => number; width: number; format: (v: number) => string }) {
  return (
    <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>
      {ticks.map((t) => (
        <Animated.View key={t} entering={FadeIn.duration(240)} style={{ position: 'absolute', left: 0, top: y(t) - 8, width: width - 8 }}>
          <Text fontSize="1" color="muted" text="right" numberOfLines={1} fontVariant={['tabular-nums']}>
            {format(t)}
          </Text>
        </Animated.View>
      ))}
    </RNView>
  );
}

/** Category labels. Drops every second or third one when they would touch. */
export function XAxis({ labels, xs, top, slot, active = -1 }: { labels: string[]; xs: number[]; top: number; slot: number; active?: number }) {
  const widest = Math.max(1, ...labels.map((l) => l.length)) * 6.4 + 8;
  const every = Math.max(1, Math.ceil(widest / Math.max(1, slot)));
  const w = Math.max(widest, slot);
  return (
    <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>
      {labels.map((label, i) =>
        i % every === 0 ? (
          <RNView key={`${label}-${i}`} style={{ position: 'absolute', top, left: xs[i] - w / 2, width: w, alignItems: 'center' }}>
            <Text fontSize="1" numberOfLines={1} color={active === i ? 'color' : 'muted'} fontWeight={active === i ? '600' : '400'}>
              {label}
            </Text>
          </RNView>
        ) : null,
      )}
    </RNView>
  );
}

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

/** Follows `x` with a spring and stays inside the chart. */
export function Tooltip({ x, y, presence, width, title, rows }: {
  x: SharedValue<number>;
  y?: SharedValue<number>;
  presence: SharedValue<number>;
  /** Width of the chart, used to keep the tooltip inside it. */
  width: number;
  title?: string;
  rows: TooltipRow[];
}) {
  const theme = useTheme();
  const w = useSharedValue(120);
  const h = useSharedValue(48);
  const placed = useSharedValue(false);
  const left = useDerivedValue(() => {
    const gap = 14;
    const flip = x.value + gap + w.value > width;
    const target = Math.max(0, Math.min(width - w.value, flip ? x.value - gap - w.value : x.value + gap));
    if (presence.value < 0.05 || !placed.value) {
      placed.value = presence.value >= 0.05;
      return target;
    }
    return withSpring(target, spring('quick'));
  });
  const style = useAnimatedStyle(() => ({
    opacity: presence.value,
    transform: [{ translateX: left.value }, { translateY: y ? Math.max(0, y.value - h.value - 14) : 0 }, { scale: 0.94 + presence.value * 0.06 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e) => {
        w.value = e.nativeEvent.layout.width;
        h.value = e.nativeEvent.layout.height;
      }}
      style={[styles.tooltip, { backgroundColor: theme['background-strong'], borderColor: theme['border-color'], boxShadow: `0 6px 20px ${theme['shadow-color']}` }, style]}
    >
      {title ? (
        <Text fontSize="1" color="muted" mb="0.75" numberOfLines={1}>
          {title}
        </Text>
      ) : null}
      <YStack gap="0.75">
        {rows.map((row) => (
          <XStack key={row.label} items="center" gap="2">
            {row.color ? <RNView style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: row.color }} /> : null}
            <Text fontSize="2" color="muted" grow={1} numberOfLines={1}>
              {row.label}
            </Text>
            <Text fontSize="2" fontWeight="600" numberOfLines={1} fontVariant={['tabular-nums']}>
              {row.value}
            </Text>
          </XStack>
        ))}
      </YStack>
    </Animated.View>
  );
}

/** Names the series. Tap one to hide or show it when `onToggle` is set. */
export function Legend({ items, hidden, onToggle }: { items: { label: string; color: string }[]; hidden?: ReadonlySet<number>; onToggle?: (index: number) => void }) {
  return (
    <XStack flexWrap="wrap" gap="1" mx="-2" mt="2">
      {items.map((item, i) => {
        const off = hidden?.has(i);
        return (
          <XStack
            key={item.label}
            items="center"
            gap="1.5"
            px="2"
            py="1"
            rounded="2"
            bg={onToggle ? 'transparent hover:background-hover' : undefined}
            opacity={off ? 0.42 : 1}
            transition="quick"
            onPress={onToggle ? () => onToggle(i) : undefined}
            accessibilityRole={onToggle ? 'switch' : undefined}
            accessibilityState={onToggle ? { checked: !off } : undefined}
          >
            <RNView style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: item.color }} />
            <Text fontSize="2" color="muted">
              {item.label}
            </Text>
          </XStack>
        );
      })}
    </XStack>
  );
}

/** Series visibility for charts whose legend can be tapped. The last visible series stays on. */
export function useHidden(count: number): [ReadonlySet<number>, (index: number) => void] {
  const [hidden, setHidden] = useState<ReadonlySet<number>>(() => new Set());
  const toggle = useCallback(
    (index: number) =>
      setHidden((prev) => {
        const next = new Set(prev);
        if (next.has(index)) next.delete(index);
        else if (next.size < count - 1) next.add(index);
        return next;
      }),
    [count],
  );
  return [hidden, toggle];
}

/** Horizontal hairlines at the ticks. */
export function gridPath(plot: Plot, ys: number[]): SkPath {
  const b = Skia.PathBuilder.Make();
  for (const y of ys) {
    const line = Math.round(y) + 0.5;
    b.moveTo(plot.left, line);
    b.lineTo(plot.right, line);
  }
  return b.build();
}

/** Linear scale from values to pixels, memoised on its inputs. */
export function useYScale(ticks: number[], plot: Plot) {
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  return useMemo(() => (v: number) => plot.bottom - ((v - lo) / (hi - lo || 1)) * plot.height, [lo, hi, plot.bottom, plot.height]);
}

const styles = StyleSheet.create({
  tooltip: { position: 'absolute', top: 0, left: 0, minWidth: 92, maxWidth: 220, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
});
