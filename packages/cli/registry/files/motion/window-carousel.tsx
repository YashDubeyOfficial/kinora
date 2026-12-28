/**
 * @title Window Carousel
 * @category Carousels
 * @description The next picture opens through a growing round window over the one you are looking at.
 * @tags clip, scroll, gallery
 * @keep both pictures staying still while only the window moves
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Text } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface WindowCarouselProps {
  /** @default five titles */
  items?: string[];
  renderItem?: (index: number) => ReactNode;
}

const ITEMS = ['Dawn', 'Noon', 'Dusk', 'Night', 'Again'];

export function WindowCarousel({ items = ITEMS, renderItem = (i) => <Scenery index={i} /> }: WindowCarouselProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x / Math.max(1, size.width);
  });
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {size.width > 0 ? items.map((title, i) => <Pane key={title} {...{ i, x, size, title }}>{renderItem(i)}</Pane>) : null}
      <Animated.ScrollView horizontal pagingEnabled onScroll={onScroll} scrollEventThrottle={16} showsHorizontalScrollIndicator={false} style={StyleSheet.absoluteFill}><View style={{ width: size.width * items.length }} /></Animated.ScrollView>
    </View>
  );
}

function Pane({ i, x, size, title, children }: { i: number; x: SharedValue<number>; size: { width: number; height: number }; title: string; children: ReactNode }) {
  const { width, height } = size;
  const full = Math.hypot(width, height) * 1.04;
  const hole = (t: number) => {
    'worklet';
    return i === 0 ? full : full * Math.max(0, Math.min(1, t - i + 1)) ** 1.5;
  };
  const clip = useAnimatedStyle(() => {
    const d = hole(x.value);
    return { width: d, height: d, borderRadius: d / 2, left: (width - d) / 2, top: (height - d) / 2 };
  });
  const still = useAnimatedStyle(() => {
    const d = hole(x.value);
    return { left: (d - width) / 2, top: (d - height) / 2 };
  });
  return (
    <Animated.View style={[{ position: 'absolute', overflow: 'hidden' }, clip]}>
      <Animated.View style={[{ position: 'absolute', width, height, justifyContent: 'center' }, still]}>
        {children}
        <Text fontFamily="heading" fontWeight="700" color="#ffffff" text="center" style={{ fontSize: 64, lineHeight: 76 }}>{title}</Text>
      </Animated.View>
    </Animated.View>
  );
}
