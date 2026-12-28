/**
 * @title Goal Steps
 * @category Interaction
 * @description Tap a goal to put something toward it. The row fills up and celebrates when it is reached.
 * @tags progress, spring, count
 * @keep the row shaking its icon when the goal is met
 */
import { useState } from 'react';
import Animated, { useAnimatedStyle, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { Odometer } from './odometer';

export interface GoalStepsProps {
  /** @default three goals */
  goals?: { name: string; icon: IconName; steps: number; done: number }[];
  onChange?: (name: string, done: number) => void;
}

const GOALS: { name: string; icon: IconName; steps: number; done: number }[] = [{ name: 'A better bike', icon: 'star', steps: 5, done: 2 }, { name: 'Trip north', icon: 'pin', steps: 4, done: 3 }, { name: 'New camera', icon: 'camera', steps: 6, done: 1 }];

export function GoalSteps({ goals = GOALS, onChange }: GoalStepsProps) {
  const [done, setDone] = useState(() => goals.map((g) => g.done));
  const add = (i: number) => {
    const next = done[i] >= goals[i].steps ? 0 : done[i] + 1;
    setDone(done.map((d, k) => (k === i ? next : d)));
    onChange?.(goals[i].name, next);
  };
  return <YStack gap="3">{goals.map((g, i) => <Goal key={g.name} name={g.name} icon={g.icon} share={done[i] / g.steps} onPress={() => add(i)} />)}</YStack>;
}

function Goal({ name, icon, share, onPress }: { name: string; icon: IconName; share: number; onPress: () => void }) {
  const theme = useTheme();
  const full = share === 1;
  const fill = useAnimatedStyle(() => ({ width: withSpring(`${share * 100}%`, spring('medium')) }), [share]);
  const wave = useAnimatedStyle(() => ({ transform: [{ rotate: full ? withSequence(withRepeat(withTiming('16deg', { duration: 90 }), 5, true), withSpring('0deg', spring('bouncy'))) : '0deg' }, { scale: withSpring(full ? 1.15 : 1, spring('bouncy')) }] }), [full]);
  return (
    <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name}, ${Math.round(share * 100)} percent`} style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: theme['accent-3'] }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: theme['accent-6'] }, fill]} />
      <XStack items="center" gap="3" p="4">
        <Animated.View style={wave}><View w={46} h={46} rounded="full" items="center" justify="center" bg={full ? 'accent-9' : 'background-strong'}><Icon name={full ? 'check' : icon} color={full ? theme['on-accent'] : theme['accent-11']} /></View></Animated.View>
        <Text flex={1} fontWeight="600" fontSize="5">{name}</Text>
        <Odometer value={Math.round(share * 100)} size={24} format={(v) => `${v}%`} />
      </XStack>
    </PressScale>
  );
}
