/**
 * @title Backdrop Carousel
 * @category Carousels
 * @description The picture in front also fills the room behind it, and one backdrop melts into the next as you swipe.
 * @tags scroll, parallax, crossfade
 * @keep the backdrop being the same picture, larger and dimmer
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Scenery } from '../laboratory/scenery';
import { snapList, snapStop } from './snap';

export interface BackdropCarouselProps {
  /** @default 6 */
  count?: number;
  /** Part of the screen a card takes, 0 to 1. @default 0.7 */
  card?: number;
  /** How dark the room is, 0 to 1. @default 0.42 */
  shade?: number;
  renderItem?: (index: number) => ReactNode;
}

export function BackdropCarousel({ count = 6, card = 0.7, shade = 0.42, renderItem = (i) => <Scenery index={i} /> }: BackdropCarouselProps) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const step = width * card + 18;
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x / step;
  });
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#000000' }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {Array.from({ length: count }, (_, i) => <Back key={i} i={i} x={x}>{renderItem(i)}</Back>)}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', opacity: shade }]} />
      {width > 0 ? (
        <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} style={snapList('x')} snapToInterval={step} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, alignItems: 'center', paddingHorizontal: (width * (1 - card)) / 2 }}>
          {Array.from({ length: count }, (_, i) => <Front key={i} i={i} x={x} width={width * card}>{renderItem(i)}</Front>)}
        </Animated.ScrollView>
      ) : null}
    </View>
  );
}

function Back({ i, x, children }: { i: number; x: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: i === 0 ? 1 : interpolate(x.value, [i - 1, i], [0, 1], 'clamp'), transform: [{ scale: 1.5 }, { translateX: (x.value - i) * -26 }] }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

function Front({ i, x, width, children }: { i: number; x: SharedValue<number>; width: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = x.value - i;
    return { transform: [{ perspective: 900 }, { translateY: interpolate(Math.abs(d), [0, 1], [0, 34], 'clamp') }, { rotate: `${Math.max(-1, Math.min(1, d)) * -4}deg` }] };
  });
  return <View style={snapStop('center')}><Animated.View style={[{ width, height: width * 1.45, borderRadius: 30, overflow: 'hidden', boxShadow: '0 24px 50px rgba(0,0,0,0.35)' }, style]}>{children}</Animated.View></View>;
}
