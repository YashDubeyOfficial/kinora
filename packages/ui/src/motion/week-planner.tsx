/**
 * @title Week Planner
 * @category Pickers
 * @description Turn a day on and its hours unfold underneath. Add another slot and the week makes room.
 * @tags layout, form, switch
 * @keep the days below sliding, never jumping
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { Switch } from '../components/switch';
import { Text, useTheme, View, XStack, YStack } from '../design';

export interface WeekPlannerProps {
  /** @default Monday to Friday */
  days?: string[];
  /** Most slots in one day. @default 3 */
  most?: number;
  onChange?: (week: Record<string, string[]>) => void;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SLOTS = ['09:00 to 12:00', '13:00 to 17:00', '18:00 to 20:00'];
const move = LinearTransition.springify().damping(20).stiffness(200);

export function WeekPlanner({ days = DAYS, most = 3, onChange }: WeekPlannerProps) {
  const theme = useTheme();
  const [week, setWeek] = useState<Record<string, string[]>>({ [days[1]]: SLOTS.slice(0, 1) });
  const set = (day: string, slots: string[]) => {
    const next = { ...week, [day]: slots };
    setWeek(next);
    onChange?.(next);
  };
  return (
    <YStack gap="2">
      {days.map((day) => {
        const slots = week[day] ?? [];
        return (
          <Animated.View key={day} layout={move} style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: slots.length ? theme['accent-3'] : theme['color-3'], padding: 14, gap: 8 }}>
            <XStack items="center" justify="space-between"><Text fontWeight="600" fontSize="5">{day}</Text><Switch value={slots.length > 0} onValueChange={(on) => set(day, on ? SLOTS.slice(0, 1) : [])} label={day} /></XStack>
            {slots.map((slot, i) => (
              <Animated.View key={slot} layout={move} entering={FadeInUp.duration(240)} exiting={FadeOutUp.duration(120)}>
                <XStack items="center" justify="space-between" bg="background-strong" rounded="4" px="3" h={42}>
                  <Text fontVariant={['tabular-nums']}>{slot}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${slot}`} hitSlop={10} onPress={() => set(day, slots.filter((_, k) => k !== i))}><Icon name="close" size={16} /></Pressable>
                </XStack>
              </Animated.View>
            ))}
            {slots.length > 0 && slots.length < Math.min(most, SLOTS.length) ? (
              <Animated.View key="add" layout={move} entering={FadeInUp.duration(240)} exiting={FadeOutUp.duration(100)}>
                <Pressable accessibilityRole="button" onPress={() => set(day, [...slots, SLOTS.find((s) => !slots.includes(s))!].sort())}><View h={36} items="center" justify="center"><Text fontWeight="600" color="accent-11">Add hours</Text></View></Pressable>
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
    </YStack>
  );
}
