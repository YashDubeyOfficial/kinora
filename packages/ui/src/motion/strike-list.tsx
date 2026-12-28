/**
 * @title Strike List
 * @category Lists
 * @description Tick a task and a line is drawn through it, then the words nudge aside.
 * @tags checklist, svg, spring
 * @keep the nudge happening halfway through the line
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { ease, spring, Text, useTheme, YStack } from '../design';

export interface StrikeListProps {
  /** @default five tasks */
  items?: string[];
  onChange?: (done: string[]) => void;
}

const ITEMS = ['Water the fig tree', 'Call the bike shop', 'Book the ferry', 'Finish chapter six', 'Buy oranges'];

export function StrikeList({ items = ITEMS, onChange }: StrikeListProps) {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((d) => d !== item) : [...done, item];
    setDone(next);
    onChange?.(next);
  };
  return <YStack gap="1">{items.map((item) => <Task key={item} label={item} done={done.includes(item)} onPress={() => toggle(item)} />)}</YStack>;
}

function Task({ label, done, onPress }: { label: string; done: boolean; onPress: () => void }) {
  const theme = useTheme();
  const line = useDerivedValue(() => withTiming(done ? 1 : 0, { duration: 320, easing: ease.out }), [done]);
  const tick = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(done ? 1 : 0, spring('superBouncy')) }] }), [done]);
  const words = useAnimatedStyle(() => ({ opacity: withTiming(done ? 0.45 : 1), transform: [{ translateX: done ? withDelay(130, withSequence(withTiming(7, { duration: 90 }), withSpring(0, spring('bouncy')))) : 0 }] }), [done]);
  const strike = useAnimatedStyle(() => ({ width: `${line.value * 100}%` }));
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={done} accessibilityLabel={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}>
      <View style={{ width: 28, height: 28, borderRadius: 10, borderWidth: 2, borderColor: theme['accent-9'], alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 28, height: 28, borderRadius: 10, backgroundColor: theme['accent-9'], alignItems: 'center', justifyContent: 'center' }, tick]}><Icon name="check" size={18} strokeWidth={2.6} color={theme['on-accent']} /></Animated.View>
      </View>
      <Animated.View style={[{ justifyContent: 'center' }, words]}>
        <Text fontSize="6" fontWeight="600">{label}</Text>
        <Animated.View style={[{ position: 'absolute', height: 2.5, borderRadius: 2, backgroundColor: theme.color }, strike]} />
      </Animated.View>
    </Pressable>
  );
}
