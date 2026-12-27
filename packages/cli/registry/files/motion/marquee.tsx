/**
 * @title Marquee
 * @category Loops
 * @description A row that never ends. Grab it to scrub, throw it, and it eases back to its own pace.
 * @tags gesture, loop
 * @keep measuring one copy and repeating it, so the seam never shows
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useWidth } from './core';

export interface MarqueeProps {
  children: ReactNode;
  /** Points per second. Negative runs the other way. @default 50 */
  speed?: number;
  /** Space between copies. @default 24 */
  gap?: number;
}

export function Marquee({ children, speed = 50, gap = 24 }: MarqueeProps) {
  const reduced = useReducedMotion();
  const [width, onLayout] = useWidth();
  const [one, setOne] = useState(0);
  const x = useSharedValue(0);
  const held = useSharedValue(false);
  const extra = useSharedValue(0);
  const span = one + gap;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (one === 0) return;
    const dt = Math.min(64, timeSincePreviousFrame ?? 16) / 1000;
    if (!held.value) x.value -= ((reduced ? 0 : speed) + extra.value) * dt;
    x.value = (((x.value % span) + span) % span) - span;
  });
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    onActivate: () => {
      'worklet';
      held.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      x.value += e.changeX;
    },
    onDeactivate: (e) => {
      'worklet';
      held.value = false;
      extra.value = -e.velocityX;
      extra.value = withTiming(0, { duration: 1400 });
    },
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const copies = one > 0 ? Math.ceil(width / span) + 2 : 1;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View onLayout={onLayout} style={{ width: '100%', overflow: 'hidden' }}>
        <Animated.View style={[{ flexDirection: 'row', alignSelf: 'flex-start', gap }, style]}>
          {Array.from({ length: copies }, (_, i) => (
            <View key={i} onLayout={i === 0 ? (e) => setOne(e.nativeEvent.layout.width) : undefined} style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }} accessibilityElementsHidden={i > 0} importantForAccessibility={i > 0 ? 'no-hide-descendants' : 'auto'}>
              {children}
            </View>
          ))}
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
