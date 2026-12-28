/**
 * @title Made Badge
 * @category Interaction
 * @description A round mark that rolls open into a line of credit, then rolls itself shut.
 * @tags layout, badge, loop
 * @keep the mark turning as far as it travels
 */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { Text, useTheme } from '../design';

export interface MadeBadgeProps {
  /** @default 'Made with care' */
  label?: string;
  /** @default 'heart' */
  icon?: IconName;
  /** @default 64 */
  size?: number;
  /** Milliseconds it stays open. @default 2600 */
  hold?: number;
}

export function MadeBadge({ label = 'Made with care', icon = 'heart', size = 64, hold = 2600 }: MadeBadgeProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(true);
  const [words, setWords] = useState(0);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), hold);
    return () => clearTimeout(timer);
  }, [hold, open]);
  const t = useDerivedValue(() => withSpring(open ? 1 : 0, { mass: 1, stiffness: 110, damping: 15 }), [open]);
  const pill = useAnimatedStyle(() => ({ width: size + t.value * (words + size * 0.4) }), [words]);
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * (words + size * 0.4) }, { rotate: `${t.value * 360}deg` }] }), [words]);
  const text = useAnimatedStyle(() => ({ opacity: Math.max(0, t.value * 2 - 1) }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-expanded={open} onPress={() => setOpen(!open)}>
      <Animated.View style={[{ height: size, borderRadius: size / 2, justifyContent: 'center', overflow: 'hidden', backgroundColor: theme['accent-4'] }, pill]}>
        <Animated.View style={[{ position: 'absolute', left: size * 0.4 }, text]}><View onLayout={(e) => setWords(e.nativeEvent.layout.width)}><Text fontWeight="600" fontSize="5" color="accent-11" numberOfLines={1}>{label}</Text></View></Animated.View>
        <Animated.View style={[{ width: size - 12, height: size - 12, margin: 6, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }, mark]}><Icon name={icon} size={size * 0.42} color={theme['on-accent']} /></Animated.View>
      </Animated.View>
    </Pressable>
  );
}
