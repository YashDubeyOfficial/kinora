/**
 * @title Focus Timer
 * @category Life
 * @description Wind it up like a kitchen timer, press start, and the whole screen fills with color until the time is gone.
 * @tags timer, gesture, skia
 * @keep counting from the end time, so it stays right after the app has been away
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { PressScale } from '../components/shared';
import { Panes, useWide } from '../components/panes';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill } from '../laboratory/kit';

export interface FocusTimerProps {
  /** Minutes on the dial at the start. @default 25 */
  minutes?: number;
  /** What you are working on. @default 'Write the first page' */
  task?: string;
  onDone?: () => void;
}

const SIZE = 320;
const R = 132;

export function FocusTimer({ minutes = 25, task = 'Write the first page', onDone }: FocusTimerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  // Seconds left on the dial. A full turn is an hour.
  const left = useSharedValue(minutes * 60);
  const [shown, setShown] = useState(minutes * 60);
  const [end, setEnd] = useState<number | null>(null);
  const [rounds, setRounds] = useState(1);
  const last = useSharedValue(0);
  const running = end !== null;
  const run = useDerivedValue(() => withSpring(running ? 1 : 0, spring('slow')));
  useEffect(() => {
    if (end === null) return;
    const tick = () => {
      const s = Math.max(0, (end - Date.now()) / 1000);
      left.value = withTiming(s, { duration: 240 });
      setShown(Math.ceil(s));
      if (s > 0) return;
      setEnd(null);
      setRounds((n) => (n % 4) + 1);
      left.value = withSpring(minutes * 60, spring('lazy'));
      setShown(minutes * 60);
      onDone?.();
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [end, left, minutes, onDone]);
  const angle = (x: number, y: number) => {
    'worklet';
    return Math.atan2(y - SIZE / 2, x - SIZE / 2) / (Math.PI * 2);
  };
  const pan = usePanGesture({
    enabled: !running,
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      last.value = angle(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      const now = angle(e.x, e.y);
      let d = now - last.value;
      if (d > 0.5) d -= 1;
      if (d < -0.5) d += 1;
      last.value = now;
      left.value = Math.max(60, Math.min(3600, left.value + d * 3600));
    },
    onFinalize: () => {
      'worklet';
      left.value = withSpring(Math.round(left.value / 60) * 60, spring('snappy'));
    },
  });
  useAnimatedReaction(
    () => Math.round(left.value / 60) * 60,
    (now, was) => {
      if (!running && was !== null && now !== was) scheduleOnRN(setShown, now);
    },
  );
  const [ink, soft, paper, pale] = [theme['accent-9'], theme['color-5'], theme['on-accent'], theme['accent-8']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [turn, k] = [left.value / 3600, run.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const c = SIZE / 2;
      paint.setStrokeCap(1);
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const on = i / 60 < turn - 0.001;
        const [co, si] = [Math.cos(a), Math.sin(a)];
        const big = i % 5 === 0;
        const inner = R - (on ? 26 : big ? 20 : 12);
        paint.setColor(k > 0.5 ? (on ? paper : pale) : on ? ink : soft);
        paint.setStrokeWidth(on || big ? 5 : 3);
        canvas.drawLine(c + co * inner, c + si * inner, c + co * R, c + si * R, paint);
      }
      const a = turn * Math.PI * 2 - Math.PI / 2;
      paint.setColor(k > 0.5 ? paper : ink);
      canvas.drawCircle(c + Math.cos(a) * (R + 16), c + Math.sin(a) * (R + 16), 11 * (1 - k), paint);
    });
  });
  const flood = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0.001, run.value * 7) }] }));
  const text = running ? 'on-accent' : 'color';
  const heading = (
    <YStack items="center" gap="3">
      <Text fontSize="6" fontWeight="600" color={text}>{task}</Text>
      <XStack gap="2" accessible accessibilityLabel={`Round ${rounds} of 4`}>{[1, 2, 3, 4].map((n) => <View key={n} w={n === rounds ? 24 : 8} h={8} rounded="full" bg={n <= rounds ? (running ? 'on-accent' : 'accent-9') : running ? 'accent-8' : 'color-5'} transition="snappy" />)}</XStack>
    </YStack>
  );
  return (
    <View flex={1} bg="background" overflow="hidden">
      <View pointerEvents="none" position="absolute" top={0} left={0} right={0} bottom={0} items="center" justify="center">
        <Animated.View style={[{ width: 240, height: 240, borderRadius: 120, backgroundColor: theme['accent-9'] }, flood]} />
      </View>
      <Panes
        fill
        first={
          <YStack flex={1} items="center" justify={wide ? 'center' : 'space-between'} style={{ paddingTop: insets.top + (wide ? 0 : 26) }}>
            {wide ? null : heading}
            <GestureDetector gesture={pan}>
              <RNView
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="Minutes"
                aria-valuetext={`${Math.floor(shown / 60)} minutes ${shown % 60} seconds`}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) => {
                  if (!running) left.value = Math.max(60, Math.min(3600, left.value + (e.nativeEvent.actionName === 'increment' ? 60 : -60)));
                }}
                style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}
              >
                <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView>
                <Text fontFamily="heading" fontWeight="700" fontSize="11" color={text} fontVariant={['tabular-nums']}>{`${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`}</Text>
                <Text color={running ? 'on-accent' : 'muted'}>{running ? 'Nothing else matters' : 'Turn to set the time'}</Text>
              </RNView>
            </GestureDetector>
            <RNView />
          </YStack>
        }
        second={
          <YStack flex={wide ? 1 : undefined} items="center" justify="center" gap="8" style={{ paddingRight: insets.right, paddingBottom: insets.bottom + (wide ? 0 : 40) }}>
            {wide ? heading : null}
            <PressScale onPress={() => setEnd(running ? null : Date.now() + Math.round(left.value) * 1000)} accessibilityRole="button" accessibilityLabel={running ? 'Pause' : 'Start'}>
              <View h={64} w={200} rounded="full" items="center" justify="center" bg={running ? 'on-accent' : 'accent-9'}><Text fontWeight="600" fontSize="6" color={running ? 'accent-9' : 'on-accent'}>{running ? 'Pause' : 'Start'}</Text></View>
            </PressScale>
          </YStack>
        }
      />
    </View>
  );
}
