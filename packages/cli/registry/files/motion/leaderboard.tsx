/**
 * @title Leaderboard
 * @category Lists
 * @description Players drop in, their columns grow, and the winner turns gold last.
 * @tags layout, chart, stagger
 * @keep the winner waiting until every column has stopped
 */
import Animated, { FadeInDown, interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useEffect } from 'react';
import { Avatar } from '../components/avatar';
import { spring, Text, useTheme, View, XStack } from '../design';

export interface LeaderboardProps {
  /** @default five players */
  players?: { name: string; score: number }[];
  /** Height of the tallest column. @default 260 */
  height?: number;
  /** Milliseconds between players. @default 90 */
  stagger?: number;
}

const PLAYERS = [{ name: 'Noor Aziz', score: 610 }, { name: 'Leo Marsh', score: 840 }, { name: 'Ines Ford', score: 990 }, { name: 'Omar Bell', score: 720 }, { name: 'Tess Lund', score: 450 }];

export function Leaderboard({ players = PLAYERS, height = 260, stagger = 90 }: LeaderboardProps) {
  const best = Math.max(...players.map((p) => p.score));
  return (
    <XStack items="flex-end" justify="center" gap="2.5" h={height + 90}>
      {players.map((p, i) => (
        <Animated.View key={p.name} entering={FadeInDown.delay(i * stagger).springify().damping(14)} style={{ alignItems: 'center', gap: 8 }} accessible accessibilityLabel={`${p.name}, ${p.score}`}>
          <Avatar name={p.name} />
          <Column share={p.score / best} score={p.score} height={height} delay={players.length * stagger + 200 + i * stagger} last={players.length * stagger * 2 + 900} />
        </Animated.View>
      ))}
    </XStack>
  );
}

function Column({ share, score, height, delay, last }: { share: number; score: number; height: number; delay: number; last: number }) {
  const theme = useTheme();
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.value = withDelay(delay, withSpring(share, spring('bouncy')));
  }, [delay, grow, share]);
  const won = useSharedValue(0);
  useEffect(() => {
    if (share === 1) won.value = withDelay(last, withSpring(1, spring('medium')));
  }, [last, share, won]);
  const tall = useDerivedValue(() => 40 + grow.value * (height - 40));
  const [plain, gold] = [theme['accent-6'], theme['accent-9']];
  const style = useAnimatedStyle(() => ({ height: tall.value, backgroundColor: interpolateColor(won.value, [0, 1], [plain, gold]) }));
  return (
    <Animated.View style={[{ width: 54, borderRadius: 18, alignItems: 'center', paddingTop: 10 }, style]}>
      <View><Text fontWeight="700" fontSize="3" fontVariant={['tabular-nums']} color={share === 1 ? 'on-accent' : 'accent-11'}>{score}</Text></View>
    </Animated.View>
  );
}
