/**
 * @title Flip Card
 * @category Cards
 * @description Two sides of one card. Tap to turn it, or drag it round and let go anywhere.
 * @tags gesture, 3d, spring
 * @keep both faces reading one angle, and the finger's speed deciding which side it lands on
 */
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring } from '../design';

export interface FlipCardProps {
  front: ReactNode;
  back: ReactNode;
  /** @default 300 */
  width?: number;
  /** @default 190 */
  height?: number;
  /** Lower is more dramatic. @default 900 */
  perspective?: number;
}

export function FlipCard({ front, back, width = 300, height = 190, perspective = 900 }: FlipCardProps) {
  const angle = useSharedValue(0);
  const start = useSharedValue(0);
  const lift = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-16, 16],
    onActivate: () => {
      'worklet';
      start.value = angle.value;
      lift.value = withSpring(1, spring('quick'));
    },
    onUpdate: (e) => {
      'worklet';
      angle.value = start.value + (e.translationX / width) * 180;
    },
    onDeactivate: (e) => {
      'worklet';
      lift.value = withSpring(0, spring('bouncy'));
      angle.value = withSpring(Math.round((angle.value + e.velocityX * 0.08) / 180) * 180, spring({ duration: 620, bounce: 0.24 }));
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) angle.value = withSpring((Math.round(angle.value / 180) + 1) * 180, spring({ duration: 700, bounce: 0.24 }));
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const faceUp = useAnimatedStyle(() => {
    const seen = Math.cos((angle.value * Math.PI) / 180) >= 0;
    return { opacity: seen ? 1 : 0, zIndex: seen ? 1 : 0, transform: [{ perspective }, { scale: 1 + lift.value * 0.04 }, { rotateY: `${angle.value}deg` }] };
  });
  const faceDown = useAnimatedStyle(() => {
    const seen = Math.cos((angle.value * Math.PI) / 180) < 0;
    return { opacity: seen ? 1 : 0, zIndex: seen ? 1 : 0, transform: [{ perspective }, { scale: 1 + lift.value * 0.04 }, { rotateY: `${angle.value + 180}deg` }] };
  });
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View accessible accessibilityRole="button" accessibilityLabel="Turn the card over" accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => (angle.value = withSpring(angle.value + 180, spring('slow')))} style={{ width, height }}>
        <Animated.View style={[StyleSheet.absoluteFill, faceUp]}>{front}</Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, faceDown]}>{back}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
