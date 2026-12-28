/**
 * @title Health Rings
 * @category Health
 * @description Three rings for the day, the week behind them and the small numbers underneath. Pick a day and all of it moves.
 * @tags fitness, chart, dashboard
 * @keep every part reading from the one chosen day
 */
import { useState } from 'react';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { ProgressRingChart } from '../charts/progress-ring-chart';
import { Sparkline } from '../charts/sparkline';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { Panes } from '../components/panes';
import { Heading, spring, Surface, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';
import { Odometer } from '../motion/odometer';
import { Scroller } from './shared';

export interface HealthDay {
  label: string;
  /** Minutes moving, floors climbed and hours stood up. */
  move: number;
  climb: number;
  stand: number;
  steps: number;
  pulse: number;
  sleep: number;
}

export interface HealthRingsProps {
  days?: HealthDay[];
  /** Goals for minutes, floors and hours. @default [60, 12, 10] */
  goals?: [number, number, number];
}

const DAYS: HealthDay[] = [
  { label: 'Mon', move: 38, climb: 6, stand: 8, steps: 6240, pulse: 61, sleep: 7.2 },
  { label: 'Tue', move: 71, climb: 11, stand: 10, steps: 9810, pulse: 59, sleep: 6.8 },
  { label: 'Wed', move: 22, climb: 3, stand: 5, steps: 3105, pulse: 63, sleep: 8.1 },
  { label: 'Thu', move: 54, climb: 13, stand: 9, steps: 8422, pulse: 58, sleep: 7.6 },
  { label: 'Fri', move: 49, climb: 8, stand: 11, steps: 7650, pulse: 60, sleep: 6.4 },
  { label: 'Sat', move: 88, climb: 19, stand: 12, steps: 14230, pulse: 57, sleep: 8.4 },
  { label: 'Sun', move: 45, climb: 9, stand: 7, steps: 7018, pulse: 58, sleep: 7.9 },
];

export function HealthRings({ days = DAYS, goals = [60, 12, 10] }: HealthRingsProps) {
  const colors = useSeriesColors();
  const [at, setAt] = useState(days.length - 1);
  const day = days[at];
  const met = [day.move >= goals[0], day.climb >= goals[1], day.stand >= goals[2]].filter(Boolean).length;
  const facts: { icon: IconName; label: string; value: number; unit: string; line: number[]; places: number }[] = [
    { icon: 'pin', label: 'Steps', value: day.steps, unit: '', line: days.map((d) => d.steps), places: 0 },
    { icon: 'heart', label: 'Resting pulse', value: day.pulse, unit: ' bpm', line: days.map((d) => d.pulse), places: 0 },
    { icon: 'moon', label: 'Sleep', value: day.sleep, unit: ' h', line: days.map((d) => d.sleep), places: 1 },
  ];
  return (
    <Scroller gap={18}>
      <YStack pt="2">
        <Heading level={1}>{at === days.length - 1 ? 'Today' : day.label}</Heading>
        <Text color="muted" fontSize="5">{met === 3 ? 'All three goals met' : met === 0 ? 'Plenty of day left' : `${met} of 3 goals met`}</Text>
      </YStack>
      <Panes
        gap={18}
        stackGap={18}
        first={
          <YStack gap={18}>
            <XStack justify="space-between">
              {days.map((d, i) => <Day key={d.label} day={d} share={Math.min(1, d.move / goals[0])} on={i === at} onPress={() => setAt(i)} />)}
            </XStack>
            <Surface>
              <ProgressRingChart
                height={300}
                thickness={24}
                data={[
                  { label: 'Move', value: day.move, goal: goals[0], color: colors[0] },
                  { label: 'Climb', value: day.climb, goal: goals[1], color: colors[1] },
                  { label: 'Stand', value: day.stand, goal: goals[2], color: colors[2] },
                ]}
              />
            </Surface>
          </YStack>
        }
        second={
          <YStack gap={18}>
            {facts.map((f) => (
              <Surface key={f.label}>
                <XStack items="center" gap="3">
                  <View w={44} h={44} rounded="full" bg="accent-3" items="center" justify="center"><Icon name={f.icon} size={20} color="accent-11" /></View>
                  <YStack flex={1}>
                    <Text fontSize="3" color="muted">{f.label}</Text>
                    <Odometer value={f.value} size={24} format={(v) => `${v.toLocaleString('en-US', { minimumFractionDigits: f.places, maximumFractionDigits: f.places })}${f.unit}`} />
                  </YStack>
                  <View w={110}><Sparkline data={f.line} height={44} /></View>
                </XStack>
              </Surface>
            ))}
          </YStack>
        }
      />
    </Scroller>
  );
}

function Day({ day, share, on, onPress }: { day: HealthDay; share: number; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  const k = useDerivedValue(() => withSpring(on ? 1 : 0, spring('snappy')));
  const pill = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value), transform: [{ scale: 0.7 + k.value * 0.3 }] }));
  return (
    <PressScale to={0.9} onPress={onPress} accessibilityRole="button" accessibilityLabel={day.label} aria-selected={on} style={{ width: 42, height: 92, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 22, backgroundColor: theme['accent-9'] }, pill]} />
      <View w={12} h={42} rounded="full" justify="flex-end" overflow="hidden" bg={on ? 'rgba(255,255,255,0.35)' : 'color-4'}>
        <View w={12} rounded="full" h={42 * share} bg={on ? 'on-accent' : 'accent-9'} />
      </View>
      <Text fontSize="3" fontWeight={on ? '600' : '400'} color={on ? 'on-accent' : 'muted'}>{day.label}</Text>
    </PressScale>
  );
}
