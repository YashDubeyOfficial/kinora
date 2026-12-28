/**
 * @title Card Wallet
 * @category Cards
 * @description Bank cards overlap in a wallet. Tap one and it rises to the front while the rest drop to the bottom.
 * @tags layout, stack, spring
 * @keep the chosen card landing just before the others
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, withDelay, withSpring } from 'react-native-reanimated';
import { mix, readableOn, spring, Text, useSeriesColors, useTheme, XStack, YStack } from '../design';

export interface CardWalletProps {
  /** @default four cards */
  cards?: { name: string; digits: string; balance: string }[];
  /** @default 520 */
  height?: number;
  /** Part of each card that shows in the stack. @default 74 */
  peek?: number;
}

const CARDS = [{ name: 'Everyday', digits: '4021', balance: '$1,284' }, { name: 'Savings', digits: '7730', balance: '$9,610' }, { name: 'Travel', digits: '1188', balance: '$430' }, { name: 'Shared', digits: '5502', balance: '$2,075' }];

export function CardWallet({ cards = CARDS, height = 520, peek = 74 }: CardWalletProps) {
  const [open, setOpen] = useState(-1);
  return <View style={{ height, width: '100%' }}>{cards.map((card, i) => <Card key={card.name} {...{ card, i, open, height, peek, count: cards.length }} onPress={() => setOpen(open === i ? -1 : i)} />)}</View>;
}

function Card({ card, i, open, count, height, peek, onPress }: { card: { name: string; digits: string; balance: string }; i: number; open: number; count: number; height: number; peek: number; onPress: () => void }) {
  const theme = useTheme();
  const series = useSeriesColors();
  const color = i === 0 ? theme['accent-9'] : series[i % series.length];
  const ink = readableOn(color);
  const order = i > open ? i - 1 : i;
  const y = open < 0 ? i * peek : i === open ? 0 : height - 40 - (count - 1 - order) * 22;
  const small = open >= 0 && i !== open;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: withDelay(small ? 50 + i * 20 : 0, withSpring(y, spring(small ? 'medium' : 'bouncy'))) }, { scale: withSpring(small ? 0.94 : 1, spring('medium')) }] }), [i, small, y]);
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, height: 200, borderRadius: 24, overflow: 'hidden', backgroundColor: color, boxShadow: '0 -6px 18px rgba(0,0,0,0.12)' }, style]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${card.name} card`} aria-expanded={open === i} onPress={onPress} style={{ flex: 1, padding: 22, justifyContent: 'space-between' }}>
        <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -80, bottom: -130, backgroundColor: mix(color, '#ffffff', 0.18) }} />
        <XStack justify="space-between"><Text fontFamily="heading" fontWeight="700" fontSize="6" color={ink}>{card.name}</Text><Text fontWeight="600" color={ink}>{`•• ${card.digits}`}</Text></XStack>
        <YStack><Text fontSize="3" color={ink}>Balance</Text><Text fontFamily="heading" fontWeight="700" fontSize="8" color={ink}>{card.balance}</Text></YStack>
      </Pressable>
    </Animated.View>
  );
}
