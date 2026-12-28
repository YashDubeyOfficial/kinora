/**
 * @title Worm Tabs
 * @category Menus
 * @description Pages you can swipe, with a line under the tabs that stretches toward the next one and then catches up.
 * @tags tabs, scroll, gesture
 * @keep the front of the line leaving before the back
 */
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { interpolate, useAnimatedRef, useAnimatedStyle, useScrollViewOffset } from 'react-native-reanimated';
import { Heading, Text, useTheme, YStack } from '../design';

export interface WormTabsProps {
  /** @default four tabs */
  tabs?: string[];
  renderPage?: (index: number) => ReactNode;
}

const TABS = ['Today', 'Upcoming', 'Ideas', 'Done'];

export function WormTabs({ tabs = TABS, renderPage }: WormTabsProps) {
  const theme = useTheme();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [spots, setSpots] = useState<Record<number, { x: number; width: number }>>({});
  const pager = useAnimatedRef<Animated.ScrollView>();
  const x = useScrollViewOffset(pager);
  const range = tabs.map((_, i) => i);
  const ready = range.every((i) => spots[i]);
  const lefts = range.map((i) => spots[i]?.x ?? 0);
  const rights = range.map((i) => (spots[i]?.x ?? 0) + (spots[i]?.width ?? 0));
  const worm = useAnimatedStyle(() => {
    if (!ready || !width) return { opacity: 0 };
    const at = x.value / width;
    const base = Math.floor(at);
    const p = at - base;
    // The front runs ahead for the first half, the back follows in the second.
    const left = interpolate(base + Math.max(0, p * 2 - 1), range, lefts, 'clamp');
    const right = interpolate(base + Math.min(1, p * 2), range, rights, 'clamp');
    return { opacity: 1, transform: [{ translateX: left }], width: Math.max(8, right - left) };
  });
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: 66 }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, height: 48 }}>
        {tabs.map((tab, i) => (
          <Pressable key={tab} accessibilityRole="tab" onLayout={(e) => { const { x: left, width: wide } = e.nativeEvent.layout; setSpots((s) => ({ ...s, [i]: { x: left, width: wide } })); }} onPress={() => pager.current?.scrollTo({ x: i * width, animated: true })} style={{ justifyContent: 'center' }}><Text fontWeight="600">{tab}</Text></Pressable>
        ))}
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: 2, height: 5, borderRadius: 3, backgroundColor: theme['accent-9'] }, worm]} />
      </View>
      <Animated.ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16}>
        {tabs.map((tab, i) => <View key={tab} style={{ width, height: height - 114 }}>{renderPage ? renderPage(i) : <YStack flex={1} m="4" p="5" rounded="7" bg="accent-3" gap="2"><Heading fontSize="8">{tab}</Heading><Text color="muted">{`${(i * 5) % 7 + 2} things here`}</Text></YStack>}</View>)}
      </Animated.ScrollView>
    </View>
  );
}
