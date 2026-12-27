/**
 * @title Honeycomb
 * @category Interface
 * @description A field of round icons you can throw in any direction. They shrink as they near the edge.
 * @tags gesture, grid, fisheye
 * @keep the size coming from the distance to the middle of the screen
 */
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDecay, type SharedValue } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { readableOn, useSeriesColors, View } from '../design';
import { useStage, type Size } from './kit';

const ICONS: IconName[] = ['home', 'heart', 'mail', 'sun', 'camera', 'bolt', 'pin', 'moon', 'star', 'bag', 'clock', 'mic', 'calendar', 'bell', 'send', 'flask', 'user', 'card', 'lock'];

export interface HoneycombProps {
  /** Rings around the middle one. @default 3 */
  rings?: number;
  /** @default 74 */
  itemSize?: number;
}

function cells(rings: number) {
  const list: [number, number][] = [];
  for (let q = -rings; q <= rings; q++) for (let r = Math.max(-rings, -q - rings); r <= Math.min(rings, -q + rings); r++) list.push([q + r / 2, r * 0.866]);
  return list.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}

export function Honeycomb({ rings = 3, itemSize = 74 }: HoneycombProps) {
  const [size, onLayout] = useStage();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const step = itemSize + 8;
  const reach = rings * step * 0.75;
  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      'worklet';
      x.value += e.changeX;
      y.value += e.changeY;
    },
    onDeactivate: (e) => {
      'worklet';
      x.value = withDecay({ velocity: e.velocityX, clamp: [-reach, reach], rubberBandEffect: true, rubberBandFactor: 0.7 });
      y.value = withDecay({ velocity: e.velocityY, clamp: [-reach, reach], rubberBandEffect: true, rubberBandFactor: 0.7 });
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <View flex={1} bg="background" onLayout={onLayout} overflow="hidden" accessible accessibilityLabel="Field of icons. Drag to look around.">
        {size.width > 0 ? cells(rings).map(([cx, cy], i) => <Cell key={i} index={i} cx={cx * step} cy={cy * step} {...{ x, y, size, itemSize }} />) : null}
      </View>
    </GestureDetector>
  );
}

function Cell({ index, cx, cy, x, y, size, itemSize }: { index: number; cx: number; cy: number; x: SharedValue<number>; y: SharedValue<number>; size: Size; itemSize: number }) {
  const series = useSeriesColors();
  const color = series[(index * 3) % series.length];
  const style = useAnimatedStyle(() => {
    const px = cx + x.value;
    const py = cy + y.value;
    // How far out it is: 0 in the middle, 1 at the edge of an ellipse as big as the screen.
    const d = Math.hypot(px / (size.width * 0.56), py / (size.height * 0.5));
    const k = Math.max(0, 1 - Math.max(0, d - 0.35) ** 1.5 * 1.5);
    const pull = 1 - Math.max(0, d - 0.35) * 0.2;
    return { opacity: k < 0.06 ? 0 : 1, transform: [{ translateX: px * pull }, { translateY: py * pull }, { scale: Math.max(0.01, k * 1.08) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: size.width / 2 - itemSize / 2, top: size.height / 2 - itemSize / 2, width: itemSize, height: itemSize, borderRadius: itemSize, alignItems: 'center', justifyContent: 'center', backgroundColor: color }, style]}>
      <Icon name={ICONS[index % ICONS.length]} size={itemSize * 0.42} color={readableOn(color)} />
    </Animated.View>
  );
}
