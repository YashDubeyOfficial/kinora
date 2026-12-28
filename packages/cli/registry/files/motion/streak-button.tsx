/**
 * @title Streak Button
 * @category Buttons
 * @description Seven petals around a button, one for each day. Press to fill in today.
 * @tags button, progress, count
 * @keep the new petal overshooting before it settles
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { spring, Text, useTheme, YStack } from '../design';
import { Odometer } from './odometer';

export interface StreakButtonProps {
  /** Days done before today. @default 16 */
  days?: number;
  /** @default 200 */
  size?: number;
  onChange?: (days: number) => void;
}

export function StreakButton({ days = 16, size = 200, onChange }: StreakButtonProps) {
  const theme = useTheme();
  const [done, setDone] = useState(false);
  const total = days + (done ? 1 : 0);
  const filled = done ? days % 7 + 1 : days % 7;
  const core = size * 0.54;
  return (
    <YStack items="center" gap="5">
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {Array.from({ length: 7 }, (_, i) => <Petal key={i} i={i} on={i < filled} size={size} />)}
        <PressScale to={0.9} accessibilityRole="button" accessibilityLabel={done ? 'Done today' : 'Mark today as done'} aria-pressed={done} onPress={() => { setDone(!done); onChange?.(days + (done ? 0 : 1)); }} style={{ width: core, height: core, borderRadius: core / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? theme['accent-9'] : theme['accent-4'] }}>
          <Icon name={done ? 'check' : 'sparkle'} size={core * 0.42} color={done ? theme['on-accent'] : theme['accent-11']} />
        </PressScale>
      </View>
      <YStack items="center"><Odometer value={total} size={48} /><Text color="muted">days in a row</Text></YStack>
    </YStack>
  );
}

function Petal({ i, on, size }: { i: number; on: boolean; size: number }) {
  const theme = useTheme();
  const t = useDerivedValue(() => withSpring(on ? 1 : 0, spring('superBouncy')), [on]);
  const fill = useAnimatedStyle(() => ({ opacity: Math.min(1, t.value), transform: [{ scale: t.value }] }));
  const box = { width: size * 0.17, height: size * 0.17, borderRadius: size };
  return (
    <View style={[{ position: 'absolute', transform: [{ rotate: `${(i / 7) * 360}deg` }, { translateY: -size * 0.4 }] }, box, { backgroundColor: theme['color-4'] }]}>
      <Animated.View style={[box, { backgroundColor: theme['accent-9'] }, fill]} />
    </View>
  );
}
