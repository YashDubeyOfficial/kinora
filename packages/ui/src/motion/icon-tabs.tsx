/**
 * @title Icon Tabs
 * @category Menus
 * @description Icons in a row. The chosen one opens up to show its name and the others move along.
 * @tags tabs, layout, spring
 * @keep the name fading in only once there is room
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInRight, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { Text, useTheme, XStack } from '../design';

export interface IconTabsProps {
  /** @default four tabs */
  tabs?: { icon: IconName; label: string }[];
  onChange?: (index: number) => void;
}

const TABS: { icon: IconName; label: string }[] = [{ icon: 'home', label: 'Home' }, { icon: 'search', label: 'Explore' }, { icon: 'heart', label: 'Saved' }, { icon: 'user', label: 'Profile' }];
const move = LinearTransition.springify().damping(17).stiffness(200);

export function IconTabs({ tabs = TABS, onChange }: IconTabsProps) {
  const theme = useTheme();
  const [at, setAt] = useState(0);
  return (
    <XStack gap="2" justify="center" accessibilityRole="tablist">
      {tabs.map((tab, i) => (
        <Animated.View key={tab.label} layout={move} style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: i === at ? theme['accent-9'] : theme['color-3'] }}>
          <Pressable accessibilityRole="tab" accessibilityLabel={tab.label} aria-selected={i === at} onPress={() => { setAt(i); onChange?.(i); }} style={{ height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={tab.icon} color={i === at ? theme['on-accent'] : theme.color} />
            {i === at ? <Animated.View entering={FadeInRight.delay(90).duration(220)} exiting={FadeOut.duration(60)}><Text fontWeight="600" color="on-accent" numberOfLines={1}>{tab.label}</Text></Animated.View> : null}
          </Pressable>
        </Animated.View>
      ))}
    </XStack>
  );
}
