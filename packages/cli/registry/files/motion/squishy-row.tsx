/**
 * @title Squishy Row
 * @category Buttons
 * @description Press one button and it swells while its neighbours squeeze up to make room.
 * @tags layout, button, spring
 * @keep the total width never changing
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { spring, useTheme, XStack } from '../design';

export interface SquishyRowProps {
  /** @default ['previous', 'play', 'next', 'heart'] */
  icons?: IconName[];
  /** How much wider the held button gets. @default 1.9 */
  swell?: number;
  onPress?: (icon: IconName) => void;
}

const ICONS: IconName[] = ['previous', 'play', 'next', 'heart'];

export function SquishyRow({ icons = ICONS, swell = 1.9, onPress }: SquishyRowProps) {
  const [held, setHeld] = useState(-1);
  return (
    <XStack gap="2" w="100%" h={76}>
      {icons.map((icon, i) => <Cell key={icon} icon={icon} strong={i === 1} grow={held === i ? swell : 1} onHold={(on) => setHeld(on ? i : -1)} onPress={() => onPress?.(icon)} />)}
    </XStack>
  );
}

function Cell({ icon, grow, strong, onHold, onPress }: { icon: IconName; grow: number; strong: boolean; onHold: (on: boolean) => void; onPress: () => void }) {
  const theme = useTheme();
  const held = grow > 1;
  const shape = useAnimatedStyle(() => ({ borderRadius: withSpring(held ? 18 : 38, spring('bouncy')) }), [held]);
  return (
    <Animated.View layout={LinearTransition.springify().damping(13).stiffness(240)} style={[{ flex: grow, overflow: 'hidden', backgroundColor: strong ? theme['accent-9'] : theme['accent-4'] }, shape]}>
      <Pressable accessibilityRole="button" accessibilityLabel={icon} onPress={onPress} onPressIn={() => onHold(true)} onPressOut={() => onHold(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color={strong ? theme['on-accent'] : theme['accent-11']} />
      </Pressable>
    </Animated.View>
  );
}
