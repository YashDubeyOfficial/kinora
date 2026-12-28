/**
 * @title Side Drawer
 * @category Interface
 * @description The whole screen steps back and turns aside like a door to show the menu behind it.
 * @tags gesture, 3d, navigation
 * @keep the drag and the button driving the same number
 */
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { Icon, type IconName } from '../components/icon';
import { Heading, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

const PAGES: [IconName, string][] = [['home', 'Home'], ['heart', 'Saved'], ['calendar', 'Trips'], ['mail', 'Letters'], ['settings', 'Settings']];

export interface SideDrawerProps {
  /** How far the page turns, in degrees. @default 32 */
  angle?: number;
}

export function SideDrawer({ angle = 32 }: SideDrawerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [size, onLayout] = useStage();
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const t = useSharedValue(0);
  const start = useSharedValue(0);
  const go = (to: number) => {
    'worklet';
    t.value = withSpring(to, spring('snappy'));
    scheduleOnRN(setOpen, to === 1);
  };
  const reach = size.width * 0.62;
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    onActivate: () => {
      'worklet';
      start.value = t.value;
    },
    onUpdate: (e) => {
      'worklet';
      t.value = Math.max(-0.05, Math.min(1.12, start.value + e.translationX / Math.max(1, reach)));
    },
    onDeactivate: (e) => {
      'worklet';
      go(Math.abs(e.velocityX) > 400 ? (e.velocityX > 0 ? 1 : 0) : t.value > 0.5 ? 1 : 0);
    },
  });
  const sheet = useAnimatedStyle(() => ({
    borderRadius: interpolate(t.value, [0, 0.2, 1], [0, 30, 34], 'clamp'),
    transform: [{ perspective: 900 }, { translateX: t.value * reach }, { scale: 1 - t.value * 0.18 }, { rotateY: `${-t.value * angle}deg` }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <View flex={1} bg="accent-9" overflow="hidden" onLayout={onLayout}>
        <YStack position="absolute" left={24} top={insets.top + 70} bottom={40} gap="2" accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
          <Row index={0} t={t}>
            <XStack items="center" gap="3" mb="6"><Avatar name="Mira Okafor" /><Text color="on-accent" fontWeight="600" fontSize="5">Mira Okafor</Text></XStack>
          </Row>
          {PAGES.map(([icon, label], i) => (
            <Row key={label} index={i + 1} t={t}>
              <Pressable accessibilityRole="menuitem" aria-selected={i === page} onPress={() => { setPage(i); go(0); }}>
                <XStack items="center" gap="3" h={50} opacity={i === page ? 1 : 0.72}>
                  <Icon name={icon} color={theme['on-accent']} />
                  <Text color="on-accent" fontSize="6" fontWeight={i === page ? '700' : '500'}>{label}</Text>
                </XStack>
              </Pressable>
            </Row>
          ))}
        </YStack>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, overflow: 'hidden' }, sheet]}>
          <YStack flex={1} px="5" gap="4" style={{ paddingTop: insets.top + 60 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Close menu' : 'Open menu'} onPress={() => go(open ? 0 : 1)} hitSlop={12} style={{ alignSelf: 'flex-start' }}>
              <View w={44} h={44} rounded="full" items="center" justify="center" bg="color-3"><Icon name={open ? 'close' : 'menu'} /></View>
            </Pressable>
            <Heading fontSize="9">{PAGES[page][1]}</Heading>
            {[0, 1].map((i) => <View key={i} h={170} rounded="7" overflow="hidden"><Scenery index={page + i} /></View>)}
            <Text color="muted">Drag from the left, or press the menu</Text>
          </YStack>
          {open ? <Pressable accessibilityLabel="Close menu" onPress={() => go(0)} style={StyleSheet.absoluteFill} /> : null}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Row({ index, t, children }: { index: number; t: SharedValue<number>; children: React.ReactNode }) {
  // Each row arrives a little after the one above it.
  const style = useAnimatedStyle(() => {
    const k = interpolate(t.value, [0.15 + index * 0.07, 0.55 + index * 0.07], [0, 1], 'clamp');
    return { opacity: k, transform: [{ translateX: (1 - k) * -46 }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}
