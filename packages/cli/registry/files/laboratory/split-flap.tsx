/**
 * @title Split Flap
 * @category Interface
 * @description A departures board. Every letter flips through the alphabet until it finds its place. Tap for the next train.
 * @tags 3d, text, loop
 * @keep the four halves: two lie still while one falls and one lands
 */
import { useEffect, useState } from 'react';
import { Pressable, View as RNView } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:';
const BOARDS = [
  ['09:15', 'LISBON', 'GATE 4', 'ON TIME'],
  ['10:40', 'KYOTO', 'GATE 12', 'BOARDING'],
  ['12:05', 'OSLO', 'GATE 7', 'DELAYED'],
  ['14:30', 'QUITO', 'GATE 21', 'ON TIME'],
];
const COLUMNS = 8;

export interface SplitFlapProps {
  /** Boards to flip between, each a list of lines up to 8 letters long. */
  boards?: string[][];
  /** Time of one flip in ms. @default 70 */
  duration?: number;
}

export function SplitFlap({ boards = BOARDS, duration = 70 }: SplitFlapProps) {
  const [size, onLayout] = useStage();
  const [at, setAt] = useState(0);
  const lines = boards[at % boards.length];
  const width = Math.min(44, (size.width - 40) / COLUMNS - 4);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={lines.join(', ')} accessibilityHint="Shows the next one" onPress={() => setAt((n) => n + 1)} onLayout={onLayout} style={{ flex: 1 }}>
      <YStack flex={1} items="center" justify="center" gap="3" bg="background">
        {size.width > 0 ? lines.map((line, row) => (
          <XStack key={row} gap={4}>
            {Array.from({ length: COLUMNS }, (_, i) => <Flap key={i} to={line[i] ?? ' '} {...{ width, duration }} accent={row === lines.length - 1} />)}
          </XStack>
        )) : null}
        <Text color="muted" mt="5">Tap for the next departure</Text>
      </YStack>
    </Pressable>
  );
}

function Flap({ to, width, duration, accent }: { to: string; width: number; duration: number; accent: boolean }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [now, setNow] = useState(' ');
  const t = useSharedValue(0);
  const next = LETTERS[(LETTERS.indexOf(now) + 1) % LETTERS.length];
  const height = width * 1.5;
  useEffect(() => {
    if (now === to || !LETTERS.includes(to)) return;
    if (reduced) {
      setNow(to);
      return;
    }
    t.value = 0;
    t.value = withTiming(1, { duration, easing: Easing.linear }, (done) => {
      'worklet';
      if (done) scheduleOnRN(setNow, next);
    });
  }, [now, to, next, duration, reduced, t]);
  // While it rests, the falling half lies over the top one with the same letter.
  const falling = useAnimatedStyle(() => ({ opacity: now !== to && t.value > 0.5 ? 0 : 1, transform: [{ perspective: 300 }, { rotateX: `${now === to ? 0 : -Math.min(1, t.value * 2) * 90}deg` }] }));
  const landing = useAnimatedStyle(() => ({ opacity: now !== to && t.value > 0.5 ? 1 : 0, transform: [{ perspective: 300 }, { rotateX: `${(1 - Math.max(0, t.value * 2 - 1)) * 90}deg` }] }));
  const half = (letter: string, top: boolean) => (
    <RNView style={{ height: height / 2 - 0.75, overflow: 'hidden', backgroundColor: top ? theme['color-12'] : mix(theme['color-12'], theme.background, 0.13), borderTopLeftRadius: top ? 6 : 0, borderTopRightRadius: top ? 6 : 0, borderBottomLeftRadius: top ? 0 : 6, borderBottomRightRadius: top ? 0 : 6 }}>
      <RNView style={{ position: 'absolute', width, height, top: top ? 0 : -height / 2 - 0.75, alignItems: 'center', justifyContent: 'center' }}>
        <Text fontFamily="mono" fontWeight="600" color={accent ? theme['accent-6'] : theme.background} style={{ fontSize: width * 0.86, lineHeight: height }}>{letter}</Text>
      </RNView>
    </RNView>
  );
  return (
    <View w={width} h={height} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {half(now === to ? now : next, true)}
      <View h={1.5} />
      {half(now, false)}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, transformOrigin: '50% 100%' }, falling]}>{half(now, true)}</Animated.View>
      <Animated.View style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, transformOrigin: '50% 0%' }, landing]}>{half(next, false)}</Animated.View>
    </View>
  );
}
