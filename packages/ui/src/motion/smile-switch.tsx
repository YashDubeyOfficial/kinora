/**
 * @title Smile Switch
 * @category Buttons
 * @description A switch with a face. It looks where it is going, and cheers up when it gets there.
 * @tags switch, spring, face
 * @keep the eyes arriving before the thumb
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';

export interface SmileSwitchProps {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  /** Height of the switch. @default 72 */
  size?: number;
}

export function SmileSwitch({ value, onValueChange, size = 72 }: SmileSwitchProps) {
  const theme = useTheme();
  const [own, setOwn] = useState(false);
  const on = value ?? own;
  const t = useDerivedValue(() => withSpring(on ? 1 : 0, spring('bouncy')), [on]);
  const look = useDerivedValue(() => withSpring(on ? 1 : 0, spring('quicker')), [on]);
  const d = size - 12;
  const [off, lit, ink] = [theme['color-6'], theme['accent-9'], theme.color];
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [off, lit]) }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * (size * 0.86) }] }));
  const eyes = useAnimatedStyle(() => ({ transform: [{ translateX: (look.value - 0.5) * d * 0.26 + (look.value - t.value) * d * 0.3 }] }));
  const mouth = useAnimatedStyle(() => ({ height: d * (0.05 + 0.17 * t.value), width: d * (0.2 + 0.14 * t.value), borderBottomLeftRadius: d * 0.2 * t.value, borderBottomRightRadius: d * 0.2 * t.value }));
  const eye = { width: d * 0.1, height: d * 0.17, borderRadius: d, backgroundColor: ink };
  return (
    <Pressable accessibilityRole="switch" aria-checked={on} onPress={() => { setOwn(!on); onValueChange?.(!on); }}>
      <Animated.View style={[{ width: size * 1.86, height: size, borderRadius: size / 2, padding: 6 }, track]}>
        <Animated.View style={[{ width: d, height: d, borderRadius: d / 2, backgroundColor: theme['background-strong'], alignItems: 'center', justifyContent: 'center' }, thumb]}>
          <Animated.View style={[{ alignItems: 'center', gap: d * 0.12 }, eyes]}>
            <View style={{ flexDirection: 'row', gap: d * 0.2 }}><View style={eye} /><View style={eye} /></View>
            <Animated.View style={[{ backgroundColor: ink }, mouth]} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
