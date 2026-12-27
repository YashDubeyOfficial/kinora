/**
 * @title Jelly Tab Bar
 * @category Interface
 * @description The marker stretches toward the next tab, then snaps after it.
 * @tags navigation, spring
 * @keep the two edges of the marker running on different springs
 */
import { useState } from 'react';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { PressScale } from '../components/shared';
import { Icon, type IconName } from '../components/icon';
import { Heading, spring, useTheme, View, XStack, YStack } from '../design';

export interface JellyTabBarProps {
  tabs?: readonly { icon: IconName; label: string }[];
  onChange?: (index: number) => void;
}

const TABS = [
  { icon: 'home', label: 'Home' },
  { icon: 'search', label: 'Search' },
  { icon: 'heart', label: 'Saved' },
  { icon: 'user', label: 'You' },
] as const;

export function JellyTabBar({ tabs = TABS, onChange }: JellyTabBarProps) {
  const theme = useTheme();
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const cell = width / tabs.length;
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const go = (next: number) => {
    const fast = spring({ duration: 240, bounce: 0.1 });
    const slow = spring({ duration: 560, bounce: 0.38 });
    left.value = withSpring(next, next < index ? fast : slow);
    right.value = withSpring(next, next > index ? fast : slow);
    setIndex(next);
    onChange?.(next);
  };
  const marker = useAnimatedStyle(() => {
    const l = Math.min(left.value, right.value);
    const span = Math.abs(right.value - left.value);
    return { left: l * cell + 6, width: cell * (1 + span) - 12, transform: [{ scaleY: 1 - Math.min(0.35, span * 0.18) }] };
  });
  return (
    <YStack flex={1} bg="background">
      <Animated.View key={index} entering={FadeIn.duration(260)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Icon name={tabs[index].icon} size={56} color="accent-9" strokeWidth={1.4} />
        <Heading level={2}>{tabs[index].label}</Heading>
      </Animated.View>
      <View mx="4" mb={40} p={6} rounded="full" bg="background-strong" borderWidth={1} borderColor="border-color" shadowColor="shadow-color" shadowRadius={24} shadowOffset={{ width: 0, height: 10 }} shadowOpacity={1}>
        <XStack h={56} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist">
          {width > 0 ? <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, borderRadius: 28, backgroundColor: theme['accent-9'] }, marker]} /> : null}
          {tabs.map((t, i) => (
            <PressScale key={t.label} to={0.86} onPress={() => go(i)} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: i === index }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={t.icon} color={i === index ? 'on-accent' : 'muted'} filled={i === index && t.icon === 'heart'} />
            </PressScale>
          ))}
        </XStack>
      </View>
    </YStack>
  );
}
