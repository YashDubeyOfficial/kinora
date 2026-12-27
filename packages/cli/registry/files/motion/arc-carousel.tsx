/**
 * @title Arc Carousel
 * @category Carousels
 * @description Cards ride the rim of a wheel far below the screen. Drag to turn it, flick to send several past.
 * @tags gesture, 3d, loop
 * @keep one shared angle for the whole wheel, and each card pivoting around the wheel's center instead of its own
 */
import type { ReactNode } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { offsetOf, useReel, type ReelProps } from './core';

export interface ArcCarouselProps<T> extends ReelProps<T> {
  /** @default 220 */
  itemWidth?: number;
  /** @default 300 */
  itemHeight?: number;
  /** Radius of the wheel. Larger is flatter. @default 900 */
  radius?: number;
  /** Space between cards along the rim. @default 18 */
  gap?: number;
  /** Scale of a card once it is one step away. @default 0.9 */
  sideScale?: number;
  /** Goes round without an end. @default true */
  loop?: boolean;
}

export function ArcCarousel<T>({ data, renderItem, keyExtractor, onIndexChange, initial = 0, itemWidth = 220, itemHeight = 300, radius = 900, gap = 18, sideScale = 0.9, loop = true }: ArcCarouselProps<T>) {
  // The angle one card takes up, measured near its lower edge, where neighbours
  // on a wheel come closest.
  const step = 2 * Math.asin(Math.min(1, (itemWidth * (1 + sideScale) * 0.5 + gap) / (2 * Math.max(1, radius - itemHeight * 0.36))));
  const { position, pan, a11y } = useReel({ count: data.length, distance: itemWidth + gap, initial, loop, onIndexChange });
  const drop = radius * (1 - Math.cos(step));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View {...a11y} style={{ width: '100%', height: itemHeight + drop + 24, alignItems: 'center', overflow: 'hidden', paddingTop: 12 }}>
        {data.map((item, i) => (
          <Card key={keyExtractor?.(item, i) ?? i} {...{ position, index: i, count: data.length, loop, step, radius, sideScale }} width={itemWidth} height={itemHeight}>
            {renderItem(item, i)}
          </Card>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

interface CardProps {
  position: SharedValue<number>;
  index: number;
  count: number;
  loop: boolean;
  step: number;
  radius: number;
  sideScale: number;
  width: number;
  height: number;
  children: ReactNode;
}

function Card({ position, index, count, loop, step, radius, sideScale, width, height, children }: CardProps) {
  const style = useAnimatedStyle(() => {
    const offset = offsetOf(index, position.value, count, loop);
    const angle = offset * step;
    const away = Math.abs(offset);
    return {
      opacity: Math.abs(angle) > 1.2 ? 0 : 1,
      zIndex: 100 - Math.round(away * 10),
      transform: [{ translateX: Math.sin(angle) * radius }, { translateY: (1 - Math.cos(angle)) * radius }, { rotate: `${angle}rad` }, { scale: interpolate(away, [0, 1], [1, sideScale], 'clamp') }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', top: 12, width, height }, style]}>{children}</Animated.View>;
}
