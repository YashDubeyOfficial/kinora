/**
 * @title More Button
 * @category Buttons
 * @description A plus that turns into a cross while three choices slide out from behind it.
 * @tags button, menu, spring
 * @keep the choices leaving one after another
 */
import { useState } from 'react';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { spring, useTheme, View } from '../design';

export interface MoreButtonProps {
  /** @default ['camera', 'mic', 'pin'] */
  actions?: IconName[];
  /** @default 'up' */
  direction?: 'up' | 'left';
  /** @default 64 */
  size?: number;
  onSelect?: (action: IconName) => void;
}

const ACTIONS: IconName[] = ['camera', 'mic', 'pin'];

export function MoreButton({ actions = ACTIONS, direction = 'up', size = 64, onSelect }: MoreButtonProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const cross = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(open ? '135deg' : '0deg', spring('bouncy')) }] }), [open]);
  return (
    <View w={size} h={size}>
      {actions.map((action, i) => <Choice key={action} {...{ action, i, open, size, direction, count: actions.length }} onPress={() => { setOpen(false); onSelect?.(action); }} />)}
      <PressScale to={0.88} accessibilityRole="button" accessibilityLabel={open ? 'Close' : 'More'} aria-expanded={open} onPress={() => setOpen(!open)}>
        <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }, cross]}><Icon name="plus" size={size * 0.44} color={theme['on-accent']} /></Animated.View>
      </PressScale>
    </View>
  );
}

function Choice({ action, i, count, open, size, direction, onPress }: { action: IconName; i: number; count: number; open: boolean; size: number; direction: 'up' | 'left'; onPress: () => void }) {
  const theme = useTheme();
  const t = useDerivedValue(() => withDelay((open ? i : count - 1 - i) * 45, withSpring(open ? 1 : 0, spring(open ? 'bouncy' : 'snappy'))), [open]);
  const style = useAnimatedStyle(() => {
    const far = -(i + 1) * (size * 0.94) * t.value;
    return { opacity: Math.min(1, t.value * 2), transform: [direction === 'up' ? { translateY: far } : { translateX: far }, { scale: 0.5 + 0.38 * t.value }] };
  });
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} aria-hidden={!open} style={[{ position: 'absolute' }, style]}>
      <PressScale to={0.86} accessibilityRole="button" accessibilityLabel={action} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-4'] }}><Icon name={action} size={size * 0.4} color={theme['accent-11']} /></PressScale>
    </Animated.View>
  );
}
