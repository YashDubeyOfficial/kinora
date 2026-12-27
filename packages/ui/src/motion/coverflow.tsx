/**
 * @title Coverflow
 * @category Carousels
 * @description The middle cover faces you, and its neighbours turn away and tuck in behind it.
 * @tags gesture, 3d
 * @keep perspective first in the transform list, and side covers closing up instead of keeping their full width
 */
import type { ReactNode } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useReel, type ReelProps } from './core';

export interface CoverflowProps<T> extends ReelProps<T> {
  /** @default 210 */
  itemWidth?: number;
  /** @default 210 */
  itemHeight?: number;
  /** How far side covers turn, in degrees. @default 58 */
  turn?: number;
  /** Space between side covers. @default 46 */
  spacing?: number;
  /** Lower is more dramatic. @default 700 */
  perspective?: number;
}

export function Coverflow<T>({ data, renderItem, keyExtractor, onIndexChange, initial = 0, itemWidth = 210, itemHeight = 210, turn = 58, spacing = 46, perspective = 700 }: CoverflowProps<T>) {
  const { position, pan, a11y } = useReel({ count: data.length, distance: itemWidth * 0.55, initial, onIndexChange });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View {...a11y} style={{ width: '100%', height: itemHeight + 40, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {data.map((item, i) => (
          <Cover key={keyExtractor?.(item, i) ?? i} {...{ position, index: i, turn, spacing, perspective }} width={itemWidth} height={itemHeight}>
            {renderItem(item, i)}
          </Cover>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

function Cover({ position, index, turn, spacing, perspective, width, height, children }: { position: SharedValue<number>; index: number; turn: number; spacing: number; perspective: number; width: number; height: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const offset = index - position.value;
    const side = Math.max(-1, Math.min(1, offset));
    const beyond = offset - side;
    return {
      zIndex: 100 - Math.round(Math.abs(offset) * 10),
      opacity: interpolate(Math.abs(offset), [0, 3, 4.5], [1, 1, 0], 'clamp'),
      transform: [{ perspective }, { translateX: side * width * 0.56 + beyond * spacing }, { scale: 1 - Math.abs(side) * 0.16 }, { rotateY: `${-side * turn}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width, height }, style]}>{children}</Animated.View>;
}
