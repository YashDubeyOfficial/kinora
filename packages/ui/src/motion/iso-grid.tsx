/**
 * @title Iso Grid
 * @category Lists
 * @description A floor of tiles seen from above. The ones under your finger sink and take their neighbours down a little.
 * @tags 3d, gesture, grid
 * @keep the dip fading with distance
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';

export interface IsoGridProps {
  /** Tiles along one side. @default 7 */
  count?: number;
  /** How far a tile sinks. @default 26 */
  depth?: number;
  /** Tiles the dip reaches. @default 1.8 */
  reach?: number;
}

export function IsoGrid({ count = 7, depth = 26, reach = 1.8 }: IsoGridProps) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const cell = (Math.min(size.width, size.height) * 0.92) / count / Math.SQRT2;
  const at = useSharedValue({ x: -99, y: -99 });
  const find = (x: number, y: number) => {
    'worklet';
    // Undo the drawing below: squash first, then the quarter turn.
    const dx = x - size.width / 2;
    const dy = (y - size.height / 2) / 0.58;
    at.value = { x: (dx + dy) * Math.SQRT1_2 / cell + (count - 1) / 2, y: (dy - dx) * Math.SQRT1_2 / cell + (count - 1) / 2 };
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      find(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      find(e.x, e.y);
    },
    onFinalize: () => {
      'worklet';
      at.value = { x: -99, y: -99 };
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityLabel="A floor of tiles. Drag across it." onLayout={(e) => setSize(e.nativeEvent.layout)} style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, overflow: 'hidden' }]}>
        {cell > 0 ? Array.from({ length: count * count }, (_, i) => <Tile key={i} col={i % count} row={Math.floor(i / count)} {...{ count, cell, at, depth, reach, size }} />) : null}
      </View>
    </GestureDetector>
  );
}

function Tile({ col, row, count, cell, at, depth, reach, size }: { col: number; row: number; count: number; cell: number; at: SharedValue<{ x: number; y: number }>; depth: number; reach: number; size: { width: number; height: number } }) {
  const theme = useTheme();
  const x = (col - row) * cell * Math.SQRT1_2;
  const y = (col + row - count + 1) * cell * Math.SQRT1_2 * 0.58;
  const down = useDerivedValue(() => withSpring(Math.max(0, 1 - Math.hypot(at.value.x - col, at.value.y - row) / reach), spring('bouncy')));
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: down.value * depth }] }));
  const lit = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, down.value)) }));
  const top = { width: cell * 0.92, height: cell * 0.92, borderRadius: cell * 0.16 };
  const flat = { transform: [{ scaleY: 0.58 }, { rotate: '45deg' }] };
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size.width / 2 + x - cell * 0.46, top: size.height / 2 + y - cell * 0.46, zIndex: col + row }, place]}>
      <View style={[top, flat, { position: 'absolute', top: cell * 0.26, backgroundColor: mix(theme['accent-9'], '#000000', 0.45) }]} />
      <View style={[top, flat, { backgroundColor: theme['accent-6'], borderWidth: 1, borderColor: theme['accent-8'] }]} />
      <Animated.View style={[top, flat, { position: 'absolute', backgroundColor: theme['accent-9'] }, lit]} />
    </Animated.View>
  );
}
