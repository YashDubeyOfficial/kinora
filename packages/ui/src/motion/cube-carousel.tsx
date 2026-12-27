/**
 * @title Cube Carousel
 * @category Carousels
 * @description Each page is one face of a cube. Swipe to turn it, stop half-way and you see the corner.
 * @tags gesture, 3d
 * @keep the pivot on the shared edge of the two faces, and the shade on the face turning away
 */
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useReel, useWidth, type ReelProps } from './core';

export interface CubeCarouselProps<T> extends ReelProps<T> {
  /** Height of the cube. The width fills the parent. @default 380 */
  height?: number;
  /** Lower is more dramatic. @default 900 */
  perspective?: number;
}

export function CubeCarousel<T>({ data, renderItem, keyExtractor, onIndexChange, initial = 0, height = 380, perspective = 900 }: CubeCarouselProps<T>) {
  const [width, onLayout] = useWidth();
  const { position, pan, a11y } = useReel({ count: data.length, distance: Math.max(1, width), initial, onIndexChange });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View {...a11y} onLayout={onLayout} style={{ width: '100%', height }}>
        {width > 0
          ? data.map((item, i) => (
              <Face key={keyExtractor?.(item, i) ?? i} {...{ position, index: i, width, perspective }}>
                {renderItem(item, i)}
              </Face>
            ))
          : null}
      </Animated.View>
    </GestureDetector>
  );
}

function Face({ position, index, width, perspective, children }: { position: SharedValue<number>; index: number; width: number; perspective: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const offset = index - position.value;
    const away = Math.abs(offset);
    return {
      opacity: away >= 1 ? 0 : 1,
      zIndex: 100 - Math.round(away * 100),
      transformOrigin: offset > 0 ? 'left center' : 'right center',
      transform: [{ perspective }, { translateX: offset * width }, { rotateY: `${Math.max(-1, Math.min(1, offset)) * 90}deg` }],
    };
  });
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(0.6, Math.abs(index - position.value) * 0.7) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backfaceVisibility: 'hidden' }, style]}>
      {children}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, shade]} />
    </Animated.View>
  );
}
