/**
 * @title Drag to Sort
 * @category Interface
 * @description Hold a row, carry it, and the others step out of the way.
 * @tags gesture, list, reorder
 * @keep the order living on the UI thread, so rows never wait for a render
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { Heading, Paragraph, spring, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';

const ROW = 68;
const TASKS = ['Water the ferns', 'Reply to Mira', 'Book the ferry', 'Fix the lamp', 'Buy oranges', 'Call home'];

export interface DragToSortProps {
  items?: readonly string[];
  /** Called with the new order after a drop. */
  onReorder?: (items: string[]) => void;
}

export function DragToSort({ items = TASKS, onReorder }: DragToSortProps) {
  // places[i] is where item i sits right now.
  const places = useSharedValue(items.map((_, i) => i));
  const drop = (next: number[]) => {
    const out: string[] = [];
    next.forEach((place, i) => (out[place] = items[i]));
    onReorder?.(out);
  };
  return (
    <YStack flex={1} bg="background" px="4" justify="center" gap="5">
      <YStack gap="1">
        <Heading level={2}>Today</Heading>
        <Paragraph>Hold a row to move it.</Paragraph>
      </YStack>
      <View h={items.length * ROW}>
        {items.map((label, i) => <Row key={label} label={label} index={i} count={items.length} places={places} onDrop={drop} />)}
      </View>
    </YStack>
  );
}

interface RowProps {
  label: string;
  index: number;
  count: number;
  places: SharedValue<number[]>;
  onDrop: (places: number[]) => void;
}

function Row({ label, index, count, places, onDrop }: RowProps) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const y = useSharedValue(index * ROW);
  const start = useSharedValue(0);
  const lift = useSharedValue(0);
  const held = useSharedValue(false);
  const [top, setTop] = useState(false);
  useAnimatedReaction(
    () => places.value[index],
    (now, before) => {
      if (before !== null && now !== before && !held.value) y.value = withSpring(now * ROW, spring('snappy'));
    },
  );
  const move = (to: number) => {
    'worklet';
    const from = places.value[index];
    if (to === from) return;
    places.value = places.value.map((p, i) => (i === index ? to : p > from && p <= to ? p - 1 : p < from && p >= to ? p + 1 : p));
  };
  const pan = usePanGesture({
    activateAfterLongPress: 160,
    onActivate: () => {
      'worklet';
      held.value = true;
      start.value = y.value;
      lift.value = withSpring(1, spring('bouncy'));
      scheduleOnRN(setTop, true);
    },
    onUpdate: (e) => {
      'worklet';
      y.value = start.value + e.translationY;
      move(Math.min(count - 1, Math.max(0, Math.round(y.value / ROW))));
    },
    onFinalize: () => {
      'worklet';
      if (!held.value) return;
      held.value = false;
      y.value = withSpring(places.value[index] * ROW, spring('snappy'));
      lift.value = withSpring(0, spring('medium'));
      scheduleOnRN(setTop, false);
      scheduleOnRN(onDrop, places.value);
    },
  });
  const step = (by: number) => {
    const to = Math.min(count - 1, Math.max(0, places.value[index] + by));
    const from = places.value[index];
    places.value = places.value.map((p, i) => (i === index ? to : p === to ? from : p));
    onDrop(places.value);
  };
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { scale: 1 + lift.value * 0.035 }, { rotate: `${lift.value * -1.2}deg` }],
    boxShadow: `0px ${lift.value * 16}px ${lift.value * 34}px rgba(0, 0, 0, ${lift.value * 0.22})`,
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible
        accessibilityLabel={label}
        accessibilityActions={[{ name: 'increment', label: 'Move down' }, { name: 'decrement', label: 'Move up' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={[{ position: 'absolute', left: 0, right: 0, height: ROW - 10, zIndex: top ? 2 : 0, borderRadius: 18, backgroundColor: theme['background-strong'], borderWidth: 1, borderColor: theme['border-color'] }, style]}
      >
        <XStack flex={1} items="center" px="4" gap="3">
          <View w={10} h={26} rounded="full" bg={colors[index % colors.length]} />
          <Text flex={1} fontWeight="600" userSelect="none">{label}</Text>
          <Icon name="menu" size={18} color="muted" />
        </XStack>
      </Animated.View>
    </GestureDetector>
  );
}
