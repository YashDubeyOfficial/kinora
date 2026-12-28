/**
 * @title Ready Button
 * @category Buttons
 * @description A flat gray button that rises, takes on color and shows an arrow the moment the form is ready.
 * @tags button, state, spring
 * @keep the button gaining depth as well as color
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { Checkbox } from '../components/checkbox';
import { Icon } from '../components/icon';
import { mix, spring, Text, useTheme, View, YStack } from '../design';

export interface ReadyButtonProps {
  /** Leave it out to show a checkbox that decides. */
  ready?: boolean;
  /** @default 'Continue' */
  children?: string;
  onPress?: () => void;
}

export function ReadyButton({ ready, children = 'Continue', onPress }: ReadyButtonProps) {
  const theme = useTheme();
  const [own, setOwn] = useState(false);
  const on = ready ?? own;
  const t = useDerivedValue(() => withSpring(on ? 1 : 0, spring('bouncy')), [on]);
  const press = useSharedValue(0);
  const [gray, color, ink, dim] = [theme['color-4'], theme['accent-9'], theme['on-accent'], theme['color-9']];
  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [gray, color]), transform: [{ translateY: -7 * t.value * (1 - press.value) }] }));
  const text = useAnimatedStyle(() => ({ color: interpolateColor(t.value, [0, 1], [dim, ink]), transform: [{ translateX: -13 * t.value }] }));
  const arrow = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateX: -30 + 30 * t.value }] }));
  return (
    <YStack gap="6" w="100%">
      {ready === undefined ? <Checkbox checked={own} onCheckedChange={setOwn} label="I have read the rules" /> : null}
      <Pressable accessibilityRole="button" disabled={!on} aria-disabled={!on} onPress={onPress} onPressIn={() => { press.value = withSpring(1, spring('quicker')); }} onPressOut={() => { press.value = withSpring(0, spring('bouncy')); }}>
        <View position="absolute" top={0} left={0} right={0} bottom={0} rounded="6" style={{ backgroundColor: on ? mix(color, '#000000', 0.32) : gray }} />
        <Animated.View style={[{ height: 60, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, face]}>
          <Animated.Text style={[{ fontSize: 18, fontWeight: '600' }, text]}>{children}</Animated.Text>
          <Animated.View style={[{ position: 'absolute', right: 22 }, arrow]}><Icon name="arrow-right" color={ink} /></Animated.View>
        </Animated.View>
      </Pressable>
      <Text color="muted" text="center">{on ? 'Ready when you are' : 'Tick the box first'}</Text>
    </YStack>
  );
}
