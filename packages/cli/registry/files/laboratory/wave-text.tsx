/**
 * @title Wave Text
 * @category Drawing
 * @description A headline that rises to meet your finger, letter by letter, and rolls gently when left alone.
 * @tags text, gesture, spring
 * @keep the letters that are furthest away moving least
 */
import { useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, spring, Text, useSeriesColors, useTheme, View } from '../design';
import { Stage, useSeconds, useStage } from './kit';

export interface WaveTextProps {
  /** One word on each line. */
  lines?: string[];
  /** Height of the wave in points. @default 46 */
  height?: number;
}

export function WaveText({ lines = ['MAKE', 'IT', 'MOVE'], height = 46 }: WaveTextProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const finger = useSharedValue({ x: 0, y: 0 });
  const near = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      finger.value = { x: e.x, y: e.y };
      near.value = withSpring(1, spring('quick'));
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { x: e.x, y: e.y };
    },
    onFinalize: () => {
      'worklet';
      near.value = withSpring(0, spring('bouncy'));
    },
  });
  const longest = Math.max(...lines.map((l) => l.length));
  const font = Math.min(150, (size.width - 32) / longest / 0.74, (size.height * 0.62) / lines.length);
  return (
    <Stage onLayout={onLayout} gesture={pan} label={`${lines.join(' ')}. Drag across the letters.`} hint="Run a finger through it" background={theme.background}>
      <View flex={1} items="center" justify="center">
        {size.width > 0 ? lines.map((line, row) => (
          <View key={row} w={size.width} flexDirection="row" justify="center">
            {[...line].map((letter, i) => <Letter key={i} letter={letter} order={i + row * 3} total={longest + lines.length * 3} row={row - (lines.length - 1) / 2} {...{ font, height, time, finger, near }} cy={size.height / 2} />)}
          </View>
        )) : null}
      </View>
    </Stage>
  );
}

function Letter({ letter, order, total, row, font, height, time, finger, near, cy }: { letter: string; order: number; total: number; row: number; font: number; height: number; time: SharedValue<number>; finger: SharedValue<{ x: number; y: number }>; near: SharedValue<number>; cy: number }) {
  const series = useSeriesColors();
  const [left, setLeft] = useState(0);
  const k = (order / total) * 3;
  const ink = mix(series[Math.floor(k)], series[Math.floor(k) + 1], k % 1);
  const lift = useDerivedValue(() => {
    const [dx, dy] = [finger.value.x - left, finger.value.y - (cy + row * font * 1.02)];
    return Math.exp(-(dx * dx) / (2 * font * font * 0.6) - (dy * dy) / (2 * font * font * 0.8)) * near.value;
  });
  const soft = useDerivedValue(() => withSpring(lift.value, spring('snappy')));
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -soft.value * height + Math.sin(time.value * 1.6 + order * 0.55) * 5 }, { scaleY: 1 + soft.value * 0.42 }, { rotateZ: `${Math.sin(time.value * 1.6 + order * 0.55 + 1) * 1.6}deg` }] }));
  return (
    <Animated.View
      onLayout={(e) => setLeft(e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2)}
      style={[{ transformOrigin: 'center bottom' }, style]}
    >
      <Text fontFamily="heading" fontWeight="700" style={{ fontSize: font, lineHeight: font * 1.02, color: ink }}>{letter}</Text>
    </Animated.View>
  );
}
