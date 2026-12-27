/**
 * @title Parallax Carousel
 * @category Carousels
 * @description The picture moves slower than its frame, so every card looks like a window.
 * @tags gesture, depth
 * @keep the picture wider than the frame, so its edge never shows
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useConfig } from '../design';
import { useReel, type ReelProps } from './core';

export interface ParallaxCarouselProps<T> extends ReelProps<T> {
  /** Drawn over the picture. It slides in from the side as the card arrives. */
  renderCaption?: (item: T, index: number) => ReactNode;
  /** @default 280 */
  itemWidth?: number;
  /** @default 380 */
  itemHeight?: number;
  /** @default 14 */
  gap?: number;
  /** How much slower the picture moves, 0 to 0.5. @default 0.28 */
  depth?: number;
}

export function ParallaxCarousel<T>({ data, renderItem, renderCaption, keyExtractor, onIndexChange, initial = 0, itemWidth = 280, itemHeight = 380, gap = 14, depth = 0.28 }: ParallaxCarouselProps<T>) {
  const { position, pan, a11y } = useReel({ count: data.length, distance: itemWidth + gap, initial, onIndexChange });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View {...a11y} style={{ width: '100%', height: itemHeight, alignItems: 'center', overflow: 'hidden' }}>
        {data.map((item, i) => (
          <Window key={keyExtractor?.(item, i) ?? i} {...{ position, index: i, gap, depth }} width={itemWidth} height={itemHeight} caption={renderCaption?.(item, i)}>
            {renderItem(item, i)}
          </Window>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

function Window({ position, index, gap, depth, width, height, caption, children }: { position: SharedValue<number>; index: number; gap: number; depth: number; width: number; height: number; caption: ReactNode; children: ReactNode }) {
  const { tokens } = useConfig();
  const wide = width * (1 + depth * 2);
  const frame = useAnimatedStyle(() => ({ transform: [{ translateX: (index - position.value) * (width + gap) }, { scale: interpolate(Math.abs(index - position.value), [0, 1], [1, 0.94], 'clamp') }] }));
  const picture = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.max(-1, Math.min(1, index - position.value)) * width * depth }] }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(index - position.value), [0, 0.6], [1, 0], 'clamp'), transform: [{ translateX: (index - position.value) * 70 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', width, height, borderRadius: tokens.radius['7'], overflow: 'hidden' }, frame]}>
      <Animated.View style={[{ position: 'absolute', width: wide, height, left: -(wide - width) / 2 }, picture]}>{children}</Animated.View>
      {caption ? (
        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
          <Animated.View style={words}>{caption}</Animated.View>
        </View>
      ) : null}
    </Animated.View>
  );
}
