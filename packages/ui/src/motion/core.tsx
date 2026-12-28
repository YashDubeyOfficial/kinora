/** What the carousels share: a finger-driven position and endless wrapping. */
import { useEffect, useState } from 'react';
import type { AccessibilityActionEvent, LayoutChangeEvent } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring } from '../design';

export interface ReelProps<T> {
  data: readonly T[];
  /** Draws one item. It fills the size you set with `itemWidth` and `itemHeight`. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Stable key per item. Defaults to its position. */
  keyExtractor?: (item: T, index: number) => string;
  /** Called when a new item reaches the middle. */
  onIndexChange?: (index: number) => void;
  /** Item in the middle at the start. @default 0 */
  initial?: number;
}

/** Signed distance from `index` to `position`, the short way round when it loops. */
export function offsetOf(index: number, position: number, count: number, loop: boolean): number {
  'worklet';
  const raw = index - position;
  if (!loop) return raw;
  const half = count / 2;
  return ((((raw + half) % count) + count) % count) - half;
}

interface ReelOptions {
  count: number;
  /** How far a finger travels to move one item. */
  distance: number;
  initial?: number;
  loop?: boolean;
  vertical?: boolean;
  onIndexChange?: (index: number) => void;
}

/**
 * Position in items, so 2.5 is half-way between the third and the fourth. A drag
 * moves it, a flick carries it on, and it always settles on a whole item.
 */
export function useReel({ count, distance, initial = 0, loop = false, vertical = false, onIndexChange }: ReelOptions) {
  const position = useSharedValue(initial);
  const start = useSharedValue(initial);
  const [index, setIndex] = useState(initial);
  const last = count - 1;

  const publish = (next: number) => {
    setIndex(next);
    onIndexChange?.(next);
  };
  useAnimatedReaction(
    () => {
      const near = Math.round(position.value);
      return loop ? ((near % count) + count) % count : Math.min(last, Math.max(0, near));
    },
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(publish, now);
    },
  );
  useEffect(() => {
    if (!loop && position.value > last) position.value = withSpring(Math.max(0, last), spring('medium'));
  }, [last]);

  const pan = usePanGesture({
    activeOffsetX: vertical ? undefined : [-8, 8],
    failOffsetY: vertical ? undefined : [-14, 14],
    activeOffsetY: vertical ? [-8, 8] : undefined,
    onActivate: () => {
      'worklet';
      start.value = position.value;
    },
    onUpdate: (e) => {
      'worklet';
      const raw = start.value - (vertical ? e.translationY : e.translationX) / distance;
      position.value = loop ? raw : raw < 0 ? raw * 0.35 : raw > last ? last + (raw - last) * 0.35 : raw;
    },
    onDeactivate: (e) => {
      'worklet';
      const speed = -(vertical ? e.velocityY : e.velocityX) / distance;
      const aim = Math.round(position.value + Math.max(-3, Math.min(3, speed * 0.22)));
      position.value = withSpring(loop ? aim : Math.min(last, Math.max(0, aim)), { ...spring({ duration: 520, bounce: 0.14 }), velocity: speed });
    },
  });

  const go = (by: number) => {
    const next = Math.round(position.value) + by;
    position.value = withSpring(loop ? next : Math.min(last, Math.max(0, next)), spring('slow'));
  };
  /** Lets a screen reader move through the items. */
  const a11y = {
    accessible: true,
    accessibilityRole: 'adjustable' as const,
    'aria-valuemin': 1,
    'aria-valuemax': count,
    'aria-valuenow': index + 1,
    'aria-valuetext': `${index + 1} of ${count}`,
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (e: AccessibilityActionEvent) => go(e.nativeEvent.actionName === 'increment' ? 1 : -1),
  };
  return { position, pan, index, go, a11y };
}

export function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (e) => setWidth(e.nativeEvent.layout.width)];
}
