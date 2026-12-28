/**
 * @title Crawl Text
 * @category Type
 * @description Paragraphs drift away up a tilted floor. Drag to read faster or go back.
 * @tags 3d, text, gesture
 * @keep the drift picking up from the speed you let go at
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { Text, useTheme } from '../design';

export interface CrawlTextProps {
  /** @default 'The long way home' */
  title?: string;
  /** One entry for each paragraph. */
  lines?: string[];
  /** Points a second. @default 34 */
  speed?: number;
  /** Lean of the floor in degrees. @default 48 */
  tilt?: number;
}

const LINES = ['The last train had gone and nobody at the station seemed to mind.', 'There was a light on in the ticket office, and a radio playing something slow.', 'So we bought two coffees, took the path along the river, and started to walk.', 'It was further than we thought. It was also better than we thought.'];

export function CrawlText({ title = 'The long way home', lines = LINES, speed = 34, tilt = 48 }: CrawlTextProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [tall, setTall] = useState(0);
  const [room, setRoom] = useState(0);
  const y = useSharedValue(0);
  const v = useSharedValue(speed);
  const held = useSharedValue(false);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (held.value || !tall) return;
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    v.value += ((reduced ? 0 : speed) - v.value) * Math.min(1, dt * 1.6);
    y.value += v.value * dt;
    if (y.value > tall + room * 0.55) y.value = 0;
    if (y.value < 0) y.value = 0;
  });
  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      held.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      y.value = Math.max(0, y.value - e.changeY);
    },
    onDeactivate: (e) => {
      'worklet';
      v.value = -e.velocityY;
    },
    onFinalize: () => {
      'worklet';
      held.value = false;
    },
  });
  const floor = useAnimatedStyle(() => ({ transform: [{ translateY: room * 0.62 - y.value }] }));
  return (
    <GestureDetector gesture={pan}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme.background }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        <View style={{ flex: 1, transform: [{ perspective: 620 }, { rotateX: `${tilt}deg` }] }}>
          <Animated.View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={[{ position: 'absolute', left: '17%', right: '17%', gap: 20 }, floor]}>
            <Text fontFamily="heading" fontWeight="700" fontSize="8" color="accent-9" text="center">{title}</Text>
            {lines.map((line) => <Text key={line} fontWeight="600" fontSize="6" text="center">{line}</Text>)}
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}
