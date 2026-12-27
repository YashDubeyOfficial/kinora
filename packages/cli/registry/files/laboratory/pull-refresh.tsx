/**
 * @title Pull to Refresh
 * @category Interface
 * @description Pull the list down and a sun climbs out from behind it, spins while it loads, then sets.
 * @tags gesture, list, loading
 * @keep the pull getting heavier the further it goes
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';

const FIRST = [['Mira Okafor', 'Sent the final cut'], ['Teo Lind', 'Is at the harbour'], ['Ana Sousa', 'Shared an album']];
const LATER = [['Priya Nair', 'Tiles arrived today'], ['Joon Park', 'Booked the tall table'], ['Ines Duarte', 'Wrote you a letter'], ['Omar Haddad', 'Found your keys']];
const OPEN = 120;

export interface PullRefreshProps {
  /** Runs on release. The sun stays up until it settles. */
  onRefresh?: () => Promise<unknown>;
}

export function PullRefresh({ onRefresh }: PullRefreshProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState(FIRST);
  const y = useSharedValue(0);
  const start = useSharedValue(0);
  const spin = useSharedValue(0);
  const busy = useSharedValue(false);
  const load = async () => {
    await (onRefresh?.() ?? new Promise((resolve) => setTimeout(resolve, 1500)));
    setRows((r) => [LATER[(r.length - FIRST.length) % LATER.length], ...r].slice(0, 7));
    busy.value = false;
    y.value = withSpring(0, spring('snappy'));
    cancelAnimation(spin);
    spin.value = withTiming(0, { duration: 300 });
  };
  const pan = usePanGesture({
    activeOffsetY: 8,
    onActivate: () => {
      'worklet';
      start.value = y.value;
    },
    onUpdate: (e) => {
      'worklet';
      const pull = Math.max(0, start.value + e.translationY);
      y.value = (pull * 260) / (pull + 260);
    },
    onDeactivate: () => {
      'worklet';
      if (busy.value || y.value < OPEN * 0.8) {
        y.value = withSpring(busy.value ? OPEN : 0, spring('snappy'));
        return;
      }
      busy.value = true;
      y.value = withSpring(OPEN, spring('bouncy'));
      spin.value = withRepeat(withTiming(360, { duration: 1600, easing: Easing.linear }), -1);
      scheduleOnRN(load);
    },
  });
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], borderTopLeftRadius: Math.min(32, y.value), borderTopRightRadius: Math.min(32, y.value) }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(y.value, [0, OPEN], [90, 0], 'clamp') }, { rotate: `${y.value * 1.4 + spin.value}deg` }, { scale: interpolate(y.value, [0, OPEN, 200], [0.6, 1, 1.25], 'clamp') }] }));
  return (
    <View flex={1} bg="accent-4" overflow="hidden">
      <Animated.View style={[{ position: 'absolute', top: insets.top + 22, alignSelf: 'center', width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }, sun]}>
        {Array.from({ length: 10 }, (_, i) => <View key={i} position="absolute" w={5} h={76} style={{ transform: [{ rotate: `${i * 18}deg` }] }} justify="space-between">{[0, 1].map((k) => <View key={k} w={5} h={12} rounded="full" bg="accent-9" />)}</View>)}
        <View w={40} h={40} rounded="full" bg="accent-9" />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View accessible={false} accessibilityActions={[{ name: 'refresh', label: 'Refresh' }]} onAccessibilityAction={() => void load()} style={[{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top + 34, paddingHorizontal: 20 }, sheet]}>
          <Text fontFamily="heading" fontWeight="700" fontSize="8">Today</Text>
          <Text color="muted">Pull down for news</Text>
          <YStack mt="4">
            {rows.map(([name, line], i) => (
              <Animated.View key={name + (rows.length - i)} entering={FadeInDown.springify()}>
                <XStack items="center" gap="3" py="3" borderBottomWidth={1} borderBottomColor="border-color">
                  <Avatar name={name} />
                  <YStack><Text fontWeight="600">{name}</Text><Text fontSize="3" color="muted">{line}</Text></YStack>
                </XStack>
              </Animated.View>
            ))}
          </YStack>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
