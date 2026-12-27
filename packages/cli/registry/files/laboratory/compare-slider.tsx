/**
 * @title Compare Slider
 * @category Controls
 * @description Two pictures of one place with a line between them. Drag it to see day or night.
 * @tags gesture, image, reveal
 * @keep both pictures the full size, with only the window over the top one moving
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { ease, spring, Text } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

export interface CompareSliderProps {
  /** Leave both out for a sample. */
  before?: ReactNode;
  after?: ReactNode;
  /** @default ['Day', 'Night'] */
  labels?: [string, string];
}

export function CompareSlider({ before, after, labels = ['Day', 'Night'] }: CompareSliderProps) {
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const [ready, setReady] = useState(false);
  const t = useSharedValue(0.5);
  const start = useSharedValue(0.5);
  const held = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      start.value = t.value;
      held.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      t.value = Math.min(1, Math.max(0, start.value + e.translationX / size.width));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('bouncy'));
    },
  });
  const pane = useAnimatedStyle(() => ({ width: t.value * size.width }));
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * size.width - 1.5 }] }));
  const grip = useAnimatedStyle(() => ({ transform: [{ scale: 1 + held.value * 0.18 }] }));
  const left = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.15, 0.3], [0, 1], 'clamp') }));
  const right = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.7, 0.85], [1, 0], 'clamp') }));
  const tag = { position: 'absolute', bottom: 60, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: 'rgba(10, 12, 28, 0.55)' } as const;
  return (
    <GestureDetector gesture={pan}>
      <RNView
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${labels[0]} and ${labels[1]}. Drag to compare.`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => (t.value = withSpring(Math.min(1, Math.max(0, t.value + (e.nativeEvent.actionName === 'increment' ? 0.2 : -0.2))), spring('medium')))}
        onLayout={(e) => {
          onLayout(e);
          if (ready || reduced) return;
          setReady(true);
          // A small nudge on arrival shows that the line moves.
          t.value = withDelay(500, withSequence(withTiming(0.36, { duration: 500, easing: ease.inOut }), withSpring(0.5, spring('superBouncy'))));
        }}
        style={{ flex: 1, overflow: 'hidden' }}
      >
        <RNView style={StyleSheet.absoluteFill}>{after ?? <Scenery index={0} night />}</RNView>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' }, pane]}>
          <RNView style={{ width: size.width, height: size.height }}>{before ?? <Scenery index={0} />}</RNView>
        </Animated.View>
        <Animated.View style={[tag, { left: 20 }, left]}><Text color="#ffffff" fontWeight="600">{labels[0]}</Text></Animated.View>
        <Animated.View style={[tag, { right: 20 }, right]}><Text color="#ffffff" fontWeight="600">{labels[1]}</Text></Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }, line]}>
          <Animated.View style={[{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#ffffff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 18px rgba(0, 0, 0, 0.3)' }, grip]}>
            <Icon name="chevron-left" size={18} color="#1b1b1b" />
            <Icon name="chevron-right" size={18} color="#1b1b1b" />
          </Animated.View>
        </Animated.View>
      </RNView>
    </GestureDetector>
  );
}
