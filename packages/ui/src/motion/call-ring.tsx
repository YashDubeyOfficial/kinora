/**
 * @title Call Ring
 * @category Loaders
 * @description Soft rings leave a button one after another while it waits for an answer.
 * @tags loop, ripple
 * @keep each ring starting where the last one is a third of the way out
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { useTheme } from '../design';
import { useLoop } from './loop';

export interface CallRingProps {
  /** @default 'mic' */
  icon?: IconName;
  /** @default 84 */
  size?: number;
  /** @default 3 */
  rings?: number;
  /** Milliseconds for one ring to fade. @default 2400 */
  duration?: number;
}

export function CallRing({ icon = 'mic', size = 84, rings = 3, duration = 2400 }: CallRingProps) {
  const theme = useTheme();
  const t = useLoop(duration, { rest: 0.4 });
  return (
    <View accessible accessibilityLabel="Calling" style={{ width: size * 3, height: size * 3, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: rings }, (_, i) => <Ring key={i} t={t} shift={i / rings} size={size} color={theme['accent-9']} />)}
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }}><Icon name={icon} size={size * 0.42} color={theme['on-accent']} /></View>
    </View>
  );
}

function Ring({ t, shift, size, color }: { t: SharedValue<number>; shift: number; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value + shift) % 1;
    return { opacity: 0.42 * (1 - p) ** 1.4, transform: [{ scale: 1 + (1 - (1 - p) ** 2) * 2 }] };
  });
  return <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}
