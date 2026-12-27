/**
 * @title Treemap Chart
 * @category Parts of a whole
 * @description Tiles sized by value and packed to stay close to square. Tap a tile and it takes the stage while the rest repack around it.
 * @tags skia, gesture, morph
 * @keep the squarified layout, the 2px gap, and labels that only show when they fit
 */
import { useState } from 'react';
import { Path, Skia } from '@shopify/react-native-skia';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { readableOn, spring, Text, View } from '../design';
import { Canvas } from '../design/skia';
import { ChartFrame, describe, formatCompact, useMorph, usePalette, useScrub, useSize, type ChartBaseProps, type Slice } from './core';

export interface TreemapChartProps extends ChartBaseProps {
  /** Tiles. Up to eight get their own color. */
  data: Slice[];
  /** Lets a tap enlarge one tile. @default true */
  focusable?: boolean;
  /** Corner radius of each tile. @default 6 */
  radius?: number;
}

type Box = [x: number, y: number, w: number, h: number];

/** Squarified treemap (Bruls, Huizing and van Wijk). Returns boxes in input order. */
export function squarify(values: number[], width: number, height: number): Box[] {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const scale = (width * height) / total;
  const items = values.map((v, i) => ({ i, area: Math.max(0, v) * scale })).sort((a, b) => b.area - a.area);
  const out: Box[] = values.map(() => [0, 0, 0, 0]);
  let [x, y, w, h] = [0, 0, width, height];
  let row: typeof items = [];
  const worst = (r: typeof items, side: number) => {
    const sum = r.reduce((a, b) => a + b.area, 0);
    const areas = r.map((b) => b.area);
    return Math.max((side * side * Math.max(...areas)) / (sum * sum), (sum * sum) / (side * side * Math.max(1e-6, Math.min(...areas))));
  };
  const flush = () => {
    const sum = row.reduce((a, b) => a + b.area, 0);
    if (w >= h) {
      const rw = h > 0 ? sum / h : 0;
      let cy = y;
      for (const b of row) {
        const bh = rw > 0 ? b.area / rw : 0;
        out[b.i] = [x, cy, rw, bh];
        cy += bh;
      }
      x += rw;
      w -= rw;
    } else {
      const rh = w > 0 ? sum / w : 0;
      let cx = x;
      for (const b of row) {
        const bw = rh > 0 ? b.area / rh : 0;
        out[b.i] = [cx, y, bw, rh];
        cx += bw;
      }
      y += rh;
      h -= rh;
    }
    row = [];
  };
  for (const item of items) {
    if (item.area <= 0) continue;
    const side = Math.min(w, h);
    if (row.length > 0 && worst([...row, item], side) > worst(row, side)) flush();
    row.push(item);
  }
  if (row.length > 0) flush();
  return out;
}

export function TreemapChart({
  data, focusable = true, radius = 6, height = 280, animated = true, duration = 900, interactive = true, formatValue = formatCompact,
  onActiveChange, colors, style,
}: TreemapChartProps) {
  const palette = usePalette(data, colors);
  const [{ width }, onLayout] = useSize();
  const [focus, setFocus] = useState(-1);
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const n = data.length;
  // A focused tile is laid out as if it held at least 55% of the total.
  const weights = data.map((d, i) => (i === focus ? Math.max(d.value, total * 1.2) : d.value));
  const boxes = squarify(weights, width, height);
  const centers = boxes.flatMap(([x, y, w, h]) => [x + w / 2, y + h / 2, 0, 0]);
  const tiles = useMorph(boxes.flat(), { animated: animated && width > 0, duration: focus >= 0 ? 650 : duration, initial: centers, spread: 0.25 });

  const scrub = useScrub((px, py) => {
    'worklet';
    for (let i = 0; i < n; i++) {
      const [x, y, w, h] = [tiles.value[i * 4], tiles.value[i * 4 + 1], tiles.value[i * 4 + 2], tiles.value[i * 4 + 3]];
      if (px >= x && px <= x + w && py >= y && py <= y + h) return i;
    }
    return -1;
  }, { enabled: interactive, onActiveChange, axis: 'both' });

  return (
    <View style={style}>
      <ChartFrame height={height} onLayout={onLayout} scrub={scrub} label={describe('Treemap', data.map((d) => ({ label: d.label, value: formatValue(d.value) })))}>
        {width > 0 ? (
          <>
            <Canvas style={{ position: 'absolute', inset: 0 }}>
              {data.map((d, i) => (
                <Tile key={d.label} {...{ i, tiles, radius }} color={palette[i]} index={scrub.index} presence={scrub.presence} />
              ))}
            </Canvas>
            {data.map((d, i) => (
              <Caption
                key={d.label}
                {...{ i, tiles }}
                ink={readableOn(palette[i])}
                label={d.label}
                value={`${formatValue(d.value)} · ${Math.round((d.value / total) * 100)}%`}
                room={[boxes[i][2], boxes[i][3]]}
                onPress={focusable && interactive ? () => setFocus((f) => (f === i ? -1 : i)) : undefined}
              />
            ))}
          </>
        ) : null}
      </ChartFrame>
    </View>
  );
}

function Tile({ i, tiles, radius, color, index, presence }: { i: number; tiles: SharedValue<number[]>; radius: number; color: string; index: SharedValue<number>; presence: SharedValue<number> }) {
  const raised = useDerivedValue(() => withSpring(index.value === i ? 1 : 0, spring('quick')));
  const path = useDerivedValue(() => {
    const [x, y, w, h] = [tiles.value[i * 4], tiles.value[i * 4 + 1], tiles.value[i * 4 + 2], tiles.value[i * 4 + 3]];
    const b = Skia.PathBuilder.Make();
    if (w > 2 && h > 2) b.addRRect(Skia.RRectXY(Skia.XYWHRect(x + 1, y + 1, w - 2, h - 2), radius, radius));
    return b.build();
  });
  const opacity = useDerivedValue(() => 1 - presence.value * (1 - raised.value) * 0.45);
  return <Path path={path} color={color} opacity={opacity} />;
}

function Caption({ i, tiles, ink, label, value, room, onPress }: { i: number; tiles: SharedValue<number[]>; ink: string; label: string; value: string; room: [number, number]; onPress?: () => void }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tiles.value[i * 4] ?? 0 }, { translateY: tiles.value[i * 4 + 1] ?? 0 }],
    width: Math.max(0, tiles.value[i * 4 + 2] ?? 0),
    height: Math.max(0, tiles.value[i * 4 + 3] ?? 0),
  }));
  const fits = room[0] > label.length * 7.4 + 20 && room[1] > 30;
  return (
    <Animated.View style={[{ position: 'absolute', overflow: 'hidden' }, style]}>
      <View flex={1} p="2.5" onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}, ${value}`}>
        {fits ? <Text fontSize="3" fontWeight="600" numberOfLines={1} style={{ color: ink }}>{label}</Text> : null}
        {fits && room[1] > 50 && room[0] > value.length * 6.6 + 20 ? <Text fontSize="2" numberOfLines={1} style={{ color: ink, opacity: 0.86 }}>{value}</Text> : null}
      </View>
    </Animated.View>
  );
}
