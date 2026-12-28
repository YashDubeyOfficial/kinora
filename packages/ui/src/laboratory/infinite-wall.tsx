/**
 * @title Infinite Wall
 * @category Interface
 * @description A wall of pictures with no edge. Throw it in any direction and it never runs out.
 * @tags gesture, layout, gallery
 * @keep the same two dozen tiles going round, however far you travel
 */
import { StyleSheet } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withDecay, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { Stage, useStage } from './kit';
import { Scenery } from './scenery';

export interface InfiniteWallProps {
  /** Tiles across the screen. @default 2.6 */
  across?: number;
}

const [COLS, ROWS] = [5, 6];

export function InfiniteWall({ across = 2.6 }: InfiniteWallProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      held.value = withSpring(1, spring('medium'));
      x.value = x.value + 0;
      y.value = y.value + 0;
    },
    onUpdate: (e) => {
      'worklet';
      x.value += e.changeX;
      y.value += e.changeY;
    },
    onDeactivate: (e) => {
      'worklet';
      x.value = withDecay({ velocity: e.velocityX, deceleration: 0.9975 });
      y.value = withDecay({ velocity: e.velocityY, deceleration: 0.9975 });
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('medium'));
    },
  });
  // Big enough that the pool always covers the screen and one tile more.
  const w = Math.max(size.width / across, size.width / (COLS - 1.3));
  const h = Math.max(w * 1.28, size.height / (ROWS - 1.3));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Wall of pictures. Drag in any direction." background={theme.background}>
      {size.width > 0 ? Array.from({ length: COLS * ROWS }, (_, i) => <Tile key={i} index={i} {...{ w, h, x, y, held }} cx={size.width / 2} cy={size.height / 2} />) : null}
    </Stage>
  );
}

function Tile({ index, w, h, x, y, held, cx, cy }: { index: number; w: number; h: number; x: SharedValue<number>; y: SharedValue<number>; held: SharedValue<number>; cx: number; cy: number }) {
  const [col, row] = [index % COLS, Math.floor(index / COLS)];
  const at = useDerivedValue(() => {
    const wrap = (v: number, all: number) => {
      'worklet';
      return ((v % all) + all) % all;
    };
    // Every other column sits half a tile lower.
    return { x: wrap(col * w + x.value + w, COLS * w) - w, y: wrap(row * h + (col % 2 ? h / 2 : 0) + y.value + h, ROWS * h) - h };
  });
  const style = useAnimatedStyle(() => {
    const [dx, dy] = [(at.value.x + w / 2 - cx) / cx, (at.value.y + h / 2 - cy) / cy];
    const s = 1 - held.value * 0.07 - Math.min(0.14, (dx * dx + dy * dy) * 0.05);
    return { transform: [{ translateX: at.value.x }, { translateY: at.value.y }, { scale: s }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h, padding: 6 }, style]}>
      <Animated.View style={{ flex: 1, borderRadius: 24, overflow: 'hidden' }}><Animated.View style={StyleSheet.absoluteFill}><Scenery index={(index * 5 + row) % 14} night={index % 7 === 3} /></Animated.View></Animated.View>
    </Animated.View>
  );
}
