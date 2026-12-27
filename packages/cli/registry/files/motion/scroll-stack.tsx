/**
 * @title Scroll Stack
 * @category Cards
 * @description Cards pin to the top as you scroll and shrink back while the next one slides over them.
 * @tags scroll, depth
 * @keep driving everything from the scroll offset, with no timers
 */
import type { ReactNode } from 'react';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

export interface ScrollStackProps<T> {
  data: readonly T[];
  renderItem: (item: T, index: number) => ReactNode;
  /** @default 300 */
  itemHeight?: number;
  /** Space between cards before they stack. @default 16 */
  gap?: number;
  /** How far each pinned card peeks out. @default 12 */
  peek?: number;
  /** Space above the first card. @default 60 */
  top?: number;
}

export function ScrollStack<T>({ data, renderItem, itemHeight = 300, gap = 16, peek = 12, top = 60 }: ScrollStackProps<T>) {
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const step = itemHeight + gap;
  return (
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: itemHeight * 0.9 }}>
      {data.map((item, i) => (
        <Pinned key={i} {...{ y, index: i, count: data.length, step, gap, peek }} height={itemHeight}>
          {renderItem(item, i)}
        </Pinned>
      ))}
    </Animated.ScrollView>
  );
}

function Pinned({ y, index, count, step, gap, peek, height, children }: { y: SharedValue<number>; index: number; count: number; step: number; gap: number; peek: number; height: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const pin = index * step - index * peek;
    const past = Math.max(0, y.value - pin);
    const covered = Math.min(count - 1 - index, past / (step - peek));
    return { transform: [{ translateY: past }, { scale: interpolate(covered, [0, 4], [1, 0.8], 'clamp') }], opacity: interpolate(covered, [2.4, 3.4], [1, 0], 'clamp') };
  });
  return <Animated.View style={[{ height, marginBottom: gap, zIndex: index, transformOrigin: 'center top' }, style]}>{children}</Animated.View>;
}
