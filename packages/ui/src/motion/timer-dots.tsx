/**
 * @title Timer Dots
 * @category Carousels
 * @description Slides that move on by themselves. The current dot stretches and fills to show how long is left.
 * @tags pagination, timer, loop
 * @keep the timer waiting while someone holds the slide
 */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, useTheme, XStack } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface TimerDotsProps {
  /** @default 5 */
  count?: number;
  /** Milliseconds for each slide. @default 3200 */
  duration?: number;
  /** @default 380 */
  height?: number;
  renderItem?: (index: number) => ReactNode;
}

export function TimerDots({ count = 5, duration = 3200, height = 380, renderItem = (i) => <Scenery index={i} /> }: TimerDotsProps) {
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const t = useSharedValue(0);
  const go = (i: number) => {
    setAt(i);
    list.current?.scrollTo({ x: i * width, animated: true });
  };
  useEffect(() => {
    t.value = 0;
  }, [at, t]);
  useEffect(() => {
    if (held || reduced || !width) return cancelAnimation(t);
    const left = duration * (1 - t.get());
    t.value = withTiming(1, { duration: left, easing: Easing.linear }, (done) => {
      'worklet';
      if (done) scheduleOnRN(go, (at + 1) % count);
    });
    return () => cancelAnimation(t);
  }, [at, count, duration, held, reduced, t, width]);
  return (
    <View style={{ gap: 18 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onTouchStart={() => setHeld(true)} onTouchEnd={() => setHeld(false)} onTouchCancel={() => setHeld(false)} onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))} style={{ height, borderRadius: 26, overflow: 'hidden' }}>
        {Array.from({ length: count }, (_, i) => <View key={i} style={{ width, height, overflow: 'hidden' }}>{renderItem(i)}</View>)}
      </ScrollView>
      <XStack gap="2" justify="center">{Array.from({ length: count }, (_, i) => <Dot key={i} on={i === at} t={t} label={`Slide ${i + 1}`} onPress={() => go(i)} />)}</XStack>
    </View>
  );
}

function Dot({ on, t, label, onPress }: { on: boolean; t: SharedValue<number>; label: string; onPress: () => void }) {
  const theme = useTheme();
  const box = useAnimatedStyle(() => ({ width: withSpring(on ? 54 : 10, spring('bouncy')) }), [on]);
  const fill = useAnimatedStyle(() => ({ width: on ? `${t.value * 100}%` : '0%' }), [on]);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-selected={on} hitSlop={10} onPress={onPress}>
      <Animated.View style={[{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: theme['accent-5'] }, box]}><Animated.View style={[{ height: 10, borderRadius: 5, backgroundColor: theme['accent-9'] }, fill]} /></Animated.View>
    </Pressable>
  );
}
