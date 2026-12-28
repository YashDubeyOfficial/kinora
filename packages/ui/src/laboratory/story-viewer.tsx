/**
 * @title Story Viewer
 * @category Interface
 * @description Full-screen pictures that move on by themselves. Tap a side to skip, hold to wait, pull down to leave.
 * @tags gesture, gallery, timer
 * @keep the bar and the change of picture running on one clock
 */
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInDown, interpolate, useAnimatedStyle, useFrameCallback, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { Button } from '../components/button';
import { Heading, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

const STORIES = [
  { title: 'First light', line: 'Nobody else on the path yet' },
  { title: 'Second breakfast', line: 'The bakery opened early for us' },
  { title: 'Over the ridge', line: 'Nine kilometres and one lost hat' },
  { title: 'Down to the water', line: 'Colder than it looks' },
];

export interface StoryViewerProps {
  stories?: { title: string; line: string }[];
  /** Seconds each one stays. @default 4 */
  seconds?: number;
  onClose?: () => void;
}

export function StoryViewer({ stories = STORIES, seconds = 4, onClose }: StoryViewerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [size, onLayout] = useStage();
  const [at, setAt] = useState(0);
  const [closed, setClosed] = useState(false);
  const part = useSharedValue(0);
  const held = useSharedValue(false);
  const down = useSharedValue(0);
  const calm = useSharedValue(1);
  const since = useSharedValue(0);
  const speed = useSharedValue(0);
  const step = (by: number) => {
    part.value = 0;
    setAt((n) => (n + by + stories.length) % stories.length);
  };
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(50, timeSincePreviousFrame ?? 16) / 1000;
    if (held.value) since.value += dt;
    if (held.value || closed) return;
    part.value += dt / seconds;
    if (part.value < 1) return;
    part.value = 0;
    scheduleOnRN(step, 1);
  });
  const leave = () => {
    setClosed(true);
    onClose?.();
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      held.value = true;
      since.value = 0;
      speed.value = 0;
      calm.value = withTiming(0, { duration: 260 });
    },
    onUpdate: (e) => {
      'worklet';
      down.value = Math.max(0, e.translationY);
      speed.value = e.velocityY;
    },
    onFinalize: (e) => {
      'worklet';
      held.value = false;
      calm.value = withTiming(1, { duration: 180 });
      if (down.value > 130 || (down.value > 30 && speed.value > 900)) {
        down.value = withTiming(size.height * 1.7, { duration: 320 });
        scheduleOnRN(leave);
        return;
      }
      const tapped = since.value < 0.25 && down.value < 8;
      down.value = withSpring(0, spring('snappy'));
      if (tapped) scheduleOnRN(step, e.x < size.width * 0.33 ? -1 : 1);
    },
  });
  const sheet = useAnimatedStyle(() => {
    const k = Math.min(1, down.value / Math.max(1, size.height));
    return { borderRadius: Math.min(36, down.value * 0.4), transform: [{ translateY: down.value * 0.8 }, { scale: 1 - k * 0.35 }] };
  });
  const drift = useAnimatedStyle(() => ({ transform: [{ scale: 1.02 + part.value * 0.1 }] }));
  const chrome = useAnimatedStyle(() => ({ opacity: calm.value }));
  const { title, line } = stories[at];
  return (
    <View flex={1} bg="background" onLayout={onLayout} overflow="hidden">
      {closed ? (
        <Animated.View entering={FadeIn} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: 16 }]}>
          <Heading fontSize="8">That was the day</Heading>
          <Button
            onPress={() => {
              part.value = 0;
              down.value = withSpring(0, spring('medium'));
              setAt(0);
              setClosed(false);
            }}
          >
            Watch again
          </Button>
        </Animated.View>
      ) : null}
      <GestureDetector gesture={pan}>
        <Animated.View
          accessible
          accessibilityLabel={`${title}. ${line}. ${at + 1} of ${stories.length}`}
          accessibilityActions={[{ name: 'increment', label: 'Next' }, { name: 'decrement', label: 'Back' }, { name: 'escape', label: 'Close' }]}
          onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'escape' ? leave() : step(e.nativeEvent.actionName === 'decrement' ? -1 : 1))}
          pointerEvents={closed ? 'none' : 'auto'}
          style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme['accent-9'] }, sheet]}
        >
          <Animated.View key={at} entering={FadeIn.duration(220)} style={StyleSheet.absoluteFill}>
            <Animated.View style={[StyleSheet.absoluteFill, drift]}><Scenery index={at} /></Animated.View>
          </Animated.View>
          <Animated.View style={[{ paddingTop: insets.top + 12, paddingHorizontal: 14, gap: 14 }, chrome]}>
            <XStack gap={5}>{stories.map((s, i) => <Bar key={s.title} part={part} state={i < at ? 1 : i > at ? 0 : -1} />)}</XStack>
            <XStack items="center" gap="3"><Avatar name="Teo Lind" /><Text fontWeight="600" color="#1c1714">Teo Lind</Text></XStack>
          </Animated.View>
          <Animated.View key={title} entering={FadeInDown.springify().damping(18)} style={{ position: 'absolute', left: 22, right: 22, bottom: 56 }}>
            <YStack gap="1"><Heading fontSize="9" color="#ffffff">{title}</Heading><Text color="#ffffff" fontSize="5">{line}</Text></YStack>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function Bar({ part, state }: { part: SharedValue<number>; state: number }) {
  const fill = useAnimatedStyle(() => ({ width: `${interpolate(state < 0 ? part.value : state, [0, 1], [0, 100], 'clamp')}%` }));
  return <View flex={1} h={4} rounded="full" overflow="hidden" bg="rgba(28,23,20,0.22)"><Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: '#1c1714' }, fill]} /></View>;
}
