/**
 * @title Add File
 * @category Interaction
 * @description Press and two sheets lift out of a folder while the plus turns into a tick.
 * @tags spring, upload, button
 * @keep the sheets fanning in opposite directions
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { spring, Text, useTheme, YStack } from '../design';

export interface AddFileProps {
  /** @default 170 */
  size?: number;
  onChange?: (added: boolean) => void;
}

export function AddFile({ size = 170, onChange }: AddFileProps) {
  const theme = useTheme();
  const [on, setOn] = useState(false);
  const flap = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateX: withSpring(on ? '-38deg' : '0deg', spring('bouncy')) }] }), [on]);
  return (
    <YStack items="center" gap="4">
      <PressScale to={0.94} accessibilityRole="button" accessibilityLabel={on ? 'Remove the files' : 'Add files'} aria-pressed={on} onPress={() => { setOn(!on); onChange?.(!on); }} style={{ width: size, height: size * 1.1, justifyContent: 'flex-end', alignItems: 'center' }}>
        <View style={{ position: 'absolute', bottom: 0, width: size, height: size * 0.72, borderRadius: size * 0.12, backgroundColor: theme['accent-8'] }} />
        <View style={{ position: 'absolute', bottom: size * 0.62, left: 0, width: size * 0.42, height: size * 0.2, borderRadius: size * 0.08, backgroundColor: theme['accent-8'] }} />
        <Sheet on={on} size={size} side={-1} />
        <Sheet on={on} size={size} side={1} />
        <Animated.View style={[{ width: size, height: size * 0.58, borderRadius: size * 0.12, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'], transformOrigin: 'bottom' }, flap]}><Icon name={on ? 'check' : 'plus'} size={size * 0.24} strokeWidth={2.4} color={theme['on-accent']} /></Animated.View>
      </PressScale>
      <Text color="muted">{on ? '2 files added' : 'Tap to add files'}</Text>
    </YStack>
  );
}

function Sheet({ on, size, side }: { on: boolean; size: number; side: number }) {
  const theme = useTheme();
  const t = useDerivedValue(() => withDelay(side > 0 ? 70 : 0, withSpring(on ? 1 : 0, spring('bouncy'))), [on]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -t.value * size * 0.36 }, { translateX: side * t.value * size * 0.13 }, { rotate: `${side * t.value * 11}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', bottom: size * 0.1, width: size * 0.62, height: size * 0.56, padding: size * 0.08, gap: size * 0.05, borderRadius: size * 0.07, borderWidth: 1, borderColor: theme['border-color'], backgroundColor: theme['background-strong'] }, style]}>
      {[0.9, 0.7, 0.8].map((k) => <View key={k} style={{ width: `${k * 100}%`, height: size * 0.035, borderRadius: 4, backgroundColor: theme['color-5'] }} />)}
    </Animated.View>
  );
}
