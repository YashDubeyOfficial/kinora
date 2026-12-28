/**
 * @title Linked Sections
 * @category Menus
 * @description Scroll the menu and the tabs follow. Tap a tab and the menu runs to that section.
 * @tags scroll, tabs, sync
 * @keep the tab row keeping the current tab in view
 */
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Heading, Text, useTheme, XStack } from '../design';

export interface LinkedSectionsProps {
  /** @default a café menu */
  sections?: { title: string; items: string[] }[];
}

const MENU = [{ title: 'Breakfast', items: ['Eggs and greens', 'Oat pancakes', 'Toast and jam', 'Fruit bowl'] }, { title: 'Soups', items: ['Tomato', 'Leek and potato', 'Miso'] }, { title: 'Sandwiches', items: ['Grilled cheese', 'Roast pepper', 'Egg mayo', 'Falafel', 'Club'] }, { title: 'Cakes', items: ['Carrot', 'Lemon', 'Walnut'] }, { title: 'Drinks', items: ['Flat white', 'Black tea', 'Ginger beer', 'Orange juice', 'Cocoa'] }];

export function LinkedSections({ sections = MENU }: LinkedSectionsProps) {
  const theme = useTheme();
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const tops = useRef<number[]>([]);
  const tabs = useRef<number[]>([]);
  const going = useRef(false);
  const [at, setAt] = useState(0);
  const show = (i: number) => {
    setAt(i);
    row.current?.scrollTo({ x: Math.max(0, (tabs.current[i] ?? 0) - 90), animated: true });
  };
  const press = (i: number) => {
    // The page passes other sections on its way. They should not light up.
    going.current = true;
    setTimeout(() => (going.current = false), 600);
    show(i);
    page.current?.scrollTo({ y: tops.current[i] ?? 0, animated: true });
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: 60 }}>
      <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 42 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 4 }}>
        {sections.map((s, i) => (
          <Pressable key={s.title} accessibilityRole="tab" aria-selected={i === at} onLayout={(e) => { tabs.current[i] = e.nativeEvent.layout.x; }} onPress={() => press(i)} style={{ height: 42, paddingHorizontal: 16, justifyContent: 'center' }}>
            {i === at ? <Animated.View layout={LinearTransition} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 21, backgroundColor: theme['accent-9'] }} /> : null}
            <Text fontWeight="600" color={i === at ? 'on-accent' : 'color'}>{s.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView ref={page} scrollEventThrottle={32} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 420 }} onScroll={(e) => {
        if (going.current) return;
        const y = e.nativeEvent.contentOffset.y + 40;
        const now = tops.current.reduce((best, top, i) => (top <= y ? i : best), 0);
        if (now !== at) show(now);
      }}>
        {sections.map((s, i) => (
          <View key={s.title} onLayout={(e) => { tops.current[i] = e.nativeEvent.layout.y; }} style={{ paddingTop: 20 }}>
            <Heading level={3}>{s.title}</Heading>
            {s.items.map((item, k) => <XStack key={item} justify="space-between" h={54} items="center" borderBottomWidth={1} borderBottomColor="border-color"><Text fontSize="5">{item}</Text><Text color="muted">{`$${(3.5 + ((i * 3 + k * 2) % 9)).toFixed(2)}`}</Text></XStack>)}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
