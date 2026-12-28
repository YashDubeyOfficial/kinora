/**
 * @title Memory Match
 * @category Interface
 * @description Sixteen cards, eight pairs. They deal themselves in, flip with weight and hop when you find two.
 * @tags game, 3d, spring
 * @keep swapping faces at the exact moment the card is edge on
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Icon, type IconName } from '../components/icon';
import { Half } from '../components/panes';
import { mix, spring, Text, useSeriesColors, useTheme, View, YStack } from '../design';
import { useStage } from './kit';

const FACES: IconName[] = ['heart', 'star', 'moon', 'sun', 'bolt', 'bell', 'flask', 'camera'];

export interface MemoryMatchProps {
  /** Eight icons, one for each pair. */
  icons?: IconName[];
  onWin?: (tries: number) => void;
}

const deal = (n: number) => {
  const deck = Array.from({ length: n * 2 }, (_, i) => i % n);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

export function MemoryMatch({ icons = FACES, onWin }: MemoryMatchProps) {
  const [size, onLayout] = useStage();
  const [game, setGame] = useState(() => ({ id: 0, deck: deal(icons.length) }));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const won = found.length === icons.length;
  const flip = (i: number) => {
    if (open.includes(i) || found.includes(game.deck[i])) return;
    // A third card puts the last two back without waiting.
    if (open.length === 2) {
      if (timer.current) clearTimeout(timer.current);
      setOpen([i]);
      return;
    }
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    setTries(tries + 1);
    if (game.deck[now[0]] === game.deck[now[1]]) {
      const all = [...found, game.deck[i]];
      setFound(all);
      setOpen([]);
      if (all.length === icons.length) onWin?.(tries + 1);
    } else timer.current = setTimeout(() => setOpen([]), 950);
  };
  const again = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen([]);
    setFound([]);
    setTries(0);
    setGame({ id: game.id + 1, deck: deal(icons.length) });
  };
  const cell = Math.min((size.width - 32) / 4, 92, (size.height * 0.62) / Math.ceil(game.deck.length / 4) / 1.2);
  return (
    <Half>
      <YStack flex={1} items="center" justify="center" gap="6" bg="background" onLayout={onLayout}>
        <YStack items="center" gap="1">
          <Text fontFamily="heading" fontWeight="700" fontSize="8">{won ? 'All of them' : `${found.length} of ${icons.length} pairs`}</Text>
          <Text color="muted">{tries === 0 ? 'Turn over two cards' : `${tries} ${tries === 1 ? 'try' : 'tries'}`}</Text>
        </YStack>
        <View w={cell * 4} h={cell * 1.2 * Math.ceil(game.deck.length / 4)} flexDirection="row" flexWrap="wrap">
          {size.width > 0 ? game.deck.map((face, i) => <Card key={`${game.id}-${i}`} index={i} face={face} icon={icons[face]} cell={cell} up={open.includes(i) || found.includes(face)} found={found.includes(face)} onPress={() => flip(i)} />) : null}
        </View>
        <Button look="soft" onPress={again}>Deal again</Button>
      </YStack>
    </Half>
  );
}

function Card({ index, face, icon, cell, up, found, onPress }: { index: number; face: number; icon: IconName; cell: number; up: boolean; found: boolean; onPress: () => void }) {
  const theme = useTheme();
  const series = useSeriesColors();
  const ink = series[face % series.length];
  const turn = useSharedValue(0);
  const dealt = useSharedValue(0);
  const hop = useSharedValue(0);
  useEffect(() => {
    dealt.value = withDelay(index * 34, withSpring(1, spring('medium')));
  }, [dealt, index]);
  useEffect(() => {
    turn.value = withSpring(up ? 1 : 0, spring('medium'));
  }, [turn, up]);
  useEffect(() => {
    if (found) hop.value = withDelay(220, withSequence(withSpring(1, spring('quickest')), withSpring(0, spring('bouncy'))));
  }, [found, hop]);
  const box = useAnimatedStyle(() => ({ opacity: Math.min(1, dealt.value * 2), transform: [{ perspective: 700 }, { translateY: (1 - dealt.value) * 260 - hop.value * 12 }, { rotateZ: `${(1 - dealt.value) * 24}deg` }, { rotateY: `${turn.value * 180}deg` }, { scale: 1 + Math.sin(Math.max(0, Math.min(1, turn.value)) * Math.PI) * 0.1 }] }));
  const back = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 1 : 0 }));
  const front = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 0 : 1 }));
  const shape = { borderRadius: cell * 0.2, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={up ? `Card ${index + 1}, ${icon}` : `Card ${index + 1}, face down`} style={{ width: cell, height: cell * 1.2, padding: 4 }}>
      <Animated.View style={[{ flex: 1 }, box]}>
        <Animated.View style={[StyleSheet.absoluteFill, shape, { backgroundColor: theme['accent-9'] }, back]}>
          <View w="44%" aspectRatio={1} rounded="full" borderWidth={3} borderColor={mix(theme['accent-9'], '#ffffff', 0.35)} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, shape, { backgroundColor: mix(theme.background, ink, found ? 0.34 : 0.16), transform: [{ rotateY: '180deg' }] }, front]}>
          <Icon name={icon} size={cell * 0.42} color={ink} filled={face < 5} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
