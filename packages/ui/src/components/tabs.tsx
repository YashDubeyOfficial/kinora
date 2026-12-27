/**
 * @title Tabs
 * @category Navigation
 * @description Panels you can swipe between. The underline follows your finger and takes the width of each label on the way.
 * @tags gesture, spring
 * @keep the underline reading the same shared value as the panels
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme } from '../design';

export interface TabsProps {
  /** Tabs with a label and the content of their panel. */
  items: { key: string; label: string; content: ReactNode }[];
  /** Index of the first tab shown. @default 0 */
  initial?: number;
  onChange?: (index: number) => void;
  /** Height of the panels. @default 180 */
  height?: number;
}

export function Tabs({ items, initial = 0, onChange, height = 180 }: TabsProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(initial);
  const [boxes, setBoxes] = useState<{ x: number; width: number }[]>([]);
  const at = useSharedValue(initial);
  const start = useSharedValue(initial);
  const last = items.length - 1;

  const settle = (next: number) => {
    if (next === index) return;
    setIndex(next);
    onChange?.(next);
  };
  const go = (next: number) => {
    at.value = withSpring(next, spring('medium'));
    settle(next);
  };
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      start.value = at.value;
    },
    onUpdate: (e) => {
      'worklet';
      const raw = start.value - e.translationX / Math.max(1, width);
      at.value = raw < 0 ? raw * 0.3 : raw > last ? last + (raw - last) * 0.3 : raw;
    },
    onDeactivate: (e) => {
      'worklet';
      const next = Math.min(last, Math.max(0, Math.round(at.value - (e.velocityX / Math.max(1, width)) * 0.18)));
      at.value = withSpring(next, spring('medium'));
      scheduleOnRN(settle, next);
    },
  });

  const ready = boxes.filter(Boolean).length === items.length;
  const stops = items.map((_, i) => i);
  const xs = stops.map((i) => boxes[i]?.x ?? 0);
  const widths = stops.map((i) => boxes[i]?.width ?? 0);
  const line = useAnimatedStyle(() => ({
    opacity: ready ? 1 : 0,
    width: stops.length > 1 ? interpolate(at.value, stops, widths, 'clamp') : (widths[0] ?? 0),
    transform: [{ translateX: stops.length > 1 ? interpolate(at.value, stops, xs, 'clamp') : (xs[0] ?? 0) }],
  }));
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: -at.value * width }] }));
  return (
    <RNView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', overflow: 'hidden' }}>
      <RNView accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 20, borderBottomWidth: 1, borderBottomColor: theme['border-color'] }}>
        {items.map((item, i) => (
          <Pressable
            key={item.key}
            onPress={() => go(i)}
            onLayout={(e) => {
              const { x, width: w } = e.nativeEvent.layout;
              setBoxes((b) => (b[i]?.x === x && b[i]?.width === w ? b : Object.assign([...b], { [i]: { x, width: w } })));
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === index }}
            style={{ height: 44, justifyContent: 'center' }}
          >
            <Text fontSize="4" fontWeight="600" color={i === index ? 'color' : 'muted'} transition="quick">{item.label}</Text>
          </Pressable>
        ))}
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: -1, height: 2.5, borderRadius: 2, backgroundColor: theme['accent-9'] }, line]} />
      </RNView>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ flexDirection: 'row', width: Math.max(1, width) * items.length, height }, strip]}>
          {items.map((item, i) => (
            <Panel key={item.key} index={i} at={at} width={width}>{item.content}</Panel>
          ))}
        </Animated.View>
      </GestureDetector>
    </RNView>
  );
}

function Panel({ index, at, width, children }: { index: number; at: SharedValue<number>; width: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(at.value - index), [0, 0.8], [1, 0], 'clamp') }));
  return <Animated.View style={[{ width, paddingTop: 16 }, style]}>{children}</Animated.View>;
}
