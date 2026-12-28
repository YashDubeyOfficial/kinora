/**
 * @title Card Fan
 * @category Interface
 * @description A hand of cards. Slide a thumb across to lift one, then flick it up onto the table.
 * @tags cards, gesture, spring
 * @keep the neighbours making room for the card you are over
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../components/icon';
import { mix, spring, Text, useSeriesColors, useTheme, View } from '../design';
import { useStage, type Size } from './kit';

export interface FanCard {
  title: string;
  icon: IconName;
}

const CARDS: FanCard[] = [
  { title: 'Sun', icon: 'sun' },
  { title: 'Moon', icon: 'moon' },
  { title: 'Heart', icon: 'heart' },
  { title: 'Star', icon: 'star' },
  { title: 'Storm', icon: 'bolt' },
  { title: 'Bell', icon: 'bell' },
  { title: 'Potion', icon: 'flask' },
];

export interface CardFanProps {
  cards?: FanCard[];
  onPlay?: (card: FanCard) => void;
}

const [W, H] = [116, 168];

export function CardFan({ cards = CARDS, onPlay }: CardFanProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [table, setTable] = useState<number[]>([]);
  const hand = cards.map((_, i) => i).filter((i) => !table.includes(i));
  const n = hand.length;
  const over = useSharedValue(-1);
  const drag = useSharedValue({ x: 0, y: 0 });
  const play = (slot: number) => {
    const card = hand[slot];
    if (card === undefined) return;
    onPlay?.(cards[card]);
    setTable([...table, card]);
  };
  const gather = () => setTable([]);
  const spread = Math.min(44, (size.width - W) / Math.max(1, n));
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      drag.value = { x: 0, y: 0 };
      over.value = n && e.y > size.height * 0.5 ? Math.max(0, Math.min(n - 1, Math.round((e.x - size.width / 2) / spread + (n - 1) / 2))) : -1;
    },
    onUpdate: (e) => {
      'worklet';
      if (over.value < 0) return;
      // Sideways browses the hand. Upward takes the card with it.
      if (e.translationY > -40) {
        over.value = Math.max(0, Math.min(n - 1, Math.round((e.x - size.width / 2) / spread + (n - 1) / 2)));
        drag.value = { x: 0, y: 0 };
      } else drag.value = { x: e.x - (size.width / 2 + (over.value - (n - 1) / 2) * spread), y: e.translationY + 40 };
    },
    onFinalize: () => {
      'worklet';
      if (n === 0) scheduleOnRN(gather);
      else if (over.value >= 0 && drag.value.y < -70) scheduleOnRN(play, over.value);
      over.value = -1;
      drag.value = { x: 0, y: 0 };
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <RNView accessible accessibilityLabel={`${n} cards in hand, ${table.length} on the table`} accessibilityActions={[{ name: 'activate', label: 'Play a card' }]} onAccessibilityAction={() => (n ? play(n - 1) : gather())} onLayout={onLayout} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme.background }]}>
        <View pointerEvents="none" position="absolute" left={0} right={0} top="26%" items="center">
          <View w={W + 22} h={H + 22} mt={-(H + 22) / 2 + 40} rounded="7" borderWidth={2} borderStyle="dashed" borderColor="color-6" items="center" justify="center"><Text color="muted" fontSize="3">Flick one here</Text></View>
        </View>
        {size.width > 0 ? cards.map((card, i) => <Card key={card.title} card={card} index={i} slot={hand.indexOf(i)} pile={table.indexOf(i)} {...{ n, size, spread, over, drag }} />) : null}
        <View pointerEvents="none" position="absolute" left={0} right={0} bottom={44} items="center"><Text fontSize="3" color="muted">{n ? 'Slide across, then flick up' : 'Touch to pick them all up'}</Text></View>
      </RNView>
    </GestureDetector>
  );
}

function Card({ card, index, slot, pile, n, size, spread, over, drag }: { card: FanCard; index: number; slot: number; pile: number; n: number; size: Size; spread: number; over: SharedValue<number>; drag: SharedValue<{ x: number; y: number }> }) {
  const theme = useTheme();
  const series = useSeriesColors();
  const ink = series[index % series.length];
  const goal = useDerivedValue(() => {
    if (pile >= 0) return { x: Math.sin(index * 5.1) * 9, y: size.height * 0.26 + 40 - size.height / 2 + Math.cos(index * 3.7) * 7, r: Math.sin(index * 7.3) * 9, s: 1 };
    const k = slot - (n - 1) / 2;
    const [mine, away] = [over.value === slot, over.value < 0 ? 0 : slot - over.value];
    const rest = size.height * 0.2 + k * k * 4.5;
    if (mine) return { x: k * spread + drag.value.x, y: rest - k * k * 4.5 - 58 + drag.value.y, r: drag.value.y < 0 ? 0 : k * 1.5, s: 1.14 };
    const push = away === 0 ? 0 : (Math.sign(away) * 26) / Math.abs(away);
    return { x: k * spread + push, y: rest, r: k * 5.5, s: 1 };
  });
  const [x, y, r, s] = [useDerivedValue(() => withSpring(goal.value.x, spring('snappy'))), useDerivedValue(() => withSpring(goal.value.y, spring('snappy'))), useDerivedValue(() => withSpring(goal.value.r, spring('snappy'))), useDerivedValue(() => withSpring(goal.value.s, spring('bouncy')))];
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { rotateZ: `${r.value}deg` }, { scale: s.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size.width / 2 - W / 2, top: size.height / 2 - H / 2, width: W, height: H, zIndex: pile >= 0 ? pile : 20 + slot, borderRadius: 20, padding: 12, justifyContent: 'space-between', backgroundColor: mix(ink, '#ffffff', 0.08), borderWidth: 3, borderColor: theme.background }, style]}>
      <Text fontWeight="700" color="#ffffff">{card.title}</Text>
      <View position="absolute" top={0} left={0} right={0} bottom={0} items="center" justify="center"><Icon name={card.icon} size={50} color="#ffffff" filled /></View>
      <Text fontWeight="700" color="#ffffff" text="right">{index + 1}</Text>
    </Animated.View>
  );
}
