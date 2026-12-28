/**
 * @title Drifting Cards
 * @category Onboarding
 * @description Tilted cards drift past a welcome message and tint the whole screen as each one crosses the middle.
 * @tags loop, welcome, crossfade
 * @keep the tint following the middle card
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Heading, Paragraph, useTheme, YStack } from '../design';
import { Scenery } from '../laboratory/scenery';
import { useLoop } from './loop';

export interface DriftingCardsProps {
  /** @default 7 */
  count?: number;
  /** Milliseconds for all cards to pass. @default 34000 */
  duration?: number;
  /** @default 'Somewhere new this weekend' */
  title?: string;
  onStart?: () => void;
  renderItem?: (index: number) => ReactNode;
}

export function DriftingCards({ count = 7, duration = 34000, title = 'Somewhere new this weekend', onStart, renderItem = (i) => <Scenery index={i} /> }: DriftingCardsProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const t = useLoop(duration, { rest: 0 });
  const wide = Math.min(250, width * 0.62);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme.background }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {Array.from({ length: count }, (_, i) => <Tint key={i} {...{ i, count, t }}>{renderItem(i)}</Tint>)}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, opacity: 0.62 }]} />
      <View style={{ height: '58%', marginTop: 50 }}>{width > 0 ? Array.from({ length: count }, (_, i) => <Card key={i} {...{ i, count, t, wide, room: width }}>{renderItem(i)}</Card>) : null}</View>
      <YStack items="center" gap="3" px="6" pt="4">
        <Animated.View entering={FadeInUp.delay(200).springify()}><Heading level={2} text="center">{title}</Heading></Animated.View>
        <Animated.View entering={FadeInUp.delay(320).springify()}><Paragraph text="center" color="muted">Pick a place, bring a friend, be back by Monday.</Paragraph></Animated.View>
        <Animated.View entering={FadeInUp.delay(440).springify()}><Button size="lg" onPress={onStart}>Show me</Button></Animated.View>
      </YStack>
    </View>
  );
}

/** Places from the middle, going round without an end. */
function offset(i: number, t: number, count: number) {
  'worklet';
  const raw = (((i - t * count) % count) + count) % count;
  return raw > count / 2 ? raw - count : raw;
}

function Card({ i, count, t, wide, room, children }: { i: number; count: number; t: SharedValue<number>; wide: number; room: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = offset(i, t.value, count);
    return { transform: [{ translateX: d * (wide + 16) }, { rotate: `${Math.max(-2, Math.min(2, d)) * 3.4}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: (room - wide) / 2, top: '8%', width: wide, height: '84%', borderRadius: 28, overflow: 'hidden', boxShadow: '0 16px 36px rgba(0,0,0,0.22)' }, style]}>{children}</Animated.View>;
}

function Tint({ i, count, t, children }: { i: number; count: number; t: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(offset(i, t.value, count))) }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.6 }] }, style]}>{children}</Animated.View>;
}
