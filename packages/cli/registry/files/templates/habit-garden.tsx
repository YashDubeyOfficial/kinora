/**
 * @title Habit Garden
 * @category Health
 * @description Four small habits. Hold one to finish it for today and the month behind it grows another square.
 * @tags habits, gesture, grid
 * @keep the hold, which makes finishing something feel like more than a tap
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, useLongPressGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/icon';
import { useWide } from '../components/panes';
import { Heading, mix, spring, Text, useScreen, useSeriesColors, useTheme, View, XStack, YStack } from '../design';
import { Odometer } from '../motion/odometer';
import { Scroller } from './shared';

export interface Habit {
  name: string;
  icon: IconName;
  /** The last 27 days, oldest first, each from 0 to 1. */
  past: number[];
}

export interface HabitGardenProps {
  habits?: Habit[];
  onFinish?: (habit: Habit, done: boolean) => void;
}

const past = (seed: number) => Array.from({ length: 27 }, (_, i) => (Math.sin(i * 3.7 + seed * 11) > -0.55 || i > 23 ? 0.45 + 0.55 * Math.abs(Math.sin(i * 1.3 + seed)) : 0));
const HABITS: Habit[] = [
  { name: 'Walk before work', icon: 'sun', past: past(1) },
  { name: 'Read ten pages', icon: 'eye', past: past(2) },
  { name: 'Call someone', icon: 'phone', past: past(3) },
  { name: 'Bed by eleven', icon: 'moon', past: past(4) },
];
const streak = (days: number[], done: boolean) => {
  let n = done ? 1 : 0;
  for (let i = days.length - 1; i >= 0 && days[i] > 0; i--) n++;
  return n;
};

const GAP = 14;

export function HabitGarden({ habits = HABITS, onFinish }: HabitGardenProps) {
  const colors = useSeriesColors();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const { width } = useScreen();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const finished = habits.filter((h) => done[h.name]).length;
  const toggle = (h: Habit) => {
    const next = !done[h.name];
    setDone((d) => ({ ...d, [h.name]: next }));
    onFinish?.(h, next);
  };
  return (
    <Scroller gap={14}>
      <XStack items="flex-end" justify="space-between" pt="2" pb="2">
        <YStack flex={1}>
          <Heading level={1}>Habits</Heading>
          <Text color="muted" fontSize="5">{finished === habits.length ? 'That is the lot. Well done' : 'Hold a card to finish it'}</Text>
        </YStack>
        <XStack items="center" gap="1"><Odometer value={finished} size={34} /><Text color="muted" fontSize="6">{`/ ${habits.length}`}</Text></XStack>
      </XStack>
      <RNView style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {habits.map((h, i) => (
          <RNView key={h.name} style={{ width: wide ? (width - 32 - GAP) / 2 - (i % 2 ? insets.right : insets.left) : '100%' }}>
            <Card habit={h} color={colors[i % colors.length]} done={!!done[h.name]} onToggle={() => toggle(h)} />
          </RNView>
        ))}
      </RNView>
    </Scroller>
  );
}

function Card({ habit, color, done, onToggle }: { habit: Habit; color: string; done: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const fill = useSharedValue(0);
  const pop = useSharedValue(1);
  const full = useSharedValue(false);
  const tint = mix(theme.background, color, 0.16);
  const hold = useLongPressGesture({
    minDuration: 720,
    maxDistance: 14,
    onBegin: () => {
      'worklet';
      pop.value = withSpring(0.97, spring('quick'));
      // A short wait, so scrolling past does not start filling the card.
      fill.value = withDelay(100, withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) }));
    },
    onActivate: () => {
      'worklet';
      full.value = true;
      pop.value = withSequence(withSpring(1.04, spring('quickest')), withSpring(1, spring('bouncy')));
      fill.value = withTiming(0, { duration: 420 });
      scheduleOnRN(onToggle);
    },
    onFinalize: () => {
      'worklet';
      if (full.value) {
        full.value = false;
        return;
      }
      cancelAnimation(fill);
      fill.value = withTiming(0, { duration: 260 });
      pop.value = withSpring(1, spring('bouncy'));
    },
  });
  const card = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const water = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const days = streak(habit.past, done);
  return (
    <GestureDetector gesture={hold}>
      <Animated.View
        accessible
        accessibilityRole="checkbox"
        aria-checked={done}
        accessibilityLabel={`${habit.name}. ${days} days in a row`}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onToggle}
        style={[{ borderRadius: 26, overflow: 'hidden', backgroundColor: tint, padding: 16, gap: 14 }, card]}
      >
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: mix(theme.background, color, 0.42) }, water]} />
        <XStack items="center" gap="3">
          <View w={44} h={44} rounded="full" items="center" justify="center" bg={done ? color : 'background'}>
            <Animated.View key={done ? 'done' : 'open'} entering={ZoomIn.springify().damping(11).stiffness(260)}><Icon name={done ? 'check' : habit.icon} size={21} color={done ? '#ffffff' : color} strokeWidth={done ? 3 : 2} /></Animated.View>
          </View>
          <YStack flex={1}><Text fontWeight="600" fontSize="5">{habit.name}</Text><Text fontSize="3" color="muted">{done ? 'Done for today' : 'Not yet today'}</Text></YStack>
          <XStack items="center" gap="1"><Icon name="bolt" size={16} filled color={color} /><Odometer value={days} size={20} /></XStack>
        </XStack>
        <XStack gap={5} flexWrap="wrap">
          {[...habit.past, done ? 1 : 0].map((v, i) => <Square key={i} level={v} color={color} today={i === habit.past.length} />)}
        </XStack>
      </Animated.View>
    </GestureDetector>
  );
}

function Square({ level, color, today }: { level: number; color: string; today: boolean }) {
  const theme = useTheme();
  const grown = useDerivedValue(() => withSpring(level > 0 ? 1 : 0, spring(today ? 'superBouncy' : 'medium')));
  const style = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0, grown.value) }], opacity: 0.25 + level * 0.75 }));
  return (
    <View w={17} h={17} rounded={6} bg={mix(theme.background, color, 0.3)} borderWidth={today ? 1.5 : 0} borderColor={color}>
      <Animated.View style={[{ position: 'absolute', top: today ? -1.5 : 0, left: today ? -1.5 : 0, width: 17, height: 17, borderRadius: 6, backgroundColor: color }, style]} />
    </View>
  );
}
