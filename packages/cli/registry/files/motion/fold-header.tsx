/**
 * @title Fold Header
 * @category Lists
 * @description A bank card tips back and folds under the title bar as the list slides over it.
 * @tags scroll, 3d, header
 * @keep the card hinging on its top edge
 */
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { Text, useTheme, XStack, YStack } from '../design';

export interface FoldHeaderProps {
  /** @default '$4,820' */
  balance?: string;
  /** @default a made-up list */
  rows?: { name: string; amount: string; icon: IconName }[];
  /** @default 210 */
  cardHeight?: number;
}

const ROWS = Array.from({ length: 16 }, (_, i) => ([{ name: 'Corner bakery', amount: '-$6.40', icon: 'bag' }, { name: 'Salary', amount: '+$2,100', icon: 'arrow-down' }, { name: 'Night bus', amount: '-$2.75', icon: 'pin' }, { name: 'Film camera', amount: '-$84.00', icon: 'camera' }] as const)[i % 4]);

export function FoldHeader({ balance = '$4,820', rows = ROWS as unknown as { name: string; amount: string; icon: IconName }[], cardHeight = 210 }: FoldHeaderProps) {
  const theme = useTheme();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const card = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, y.value / cardHeight));
    return { opacity: interpolate(p, [0.6, 1], [1, 0], 'clamp'), transform: [{ perspective: 700 }, { rotateX: `${-p * 82}deg` }, { scale: 1 - p * 0.06 }] };
  });
  const small = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [cardHeight * 0.6, cardHeight], [0, 1], 'clamp'), transform: [{ translateY: interpolate(y.value, [cardHeight * 0.6, cardHeight], [12, 0], 'clamp') }] }));
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Animated.View style={[{ position: 'absolute', left: 18, right: 18, top: 116, height: cardHeight, borderRadius: 26, padding: 22, justifyContent: 'space-between', backgroundColor: theme['accent-9'], transformOrigin: 'top' }, card]}>
        <Text color="on-accent" fontWeight="600">Everyday account</Text>
        <YStack><Text color="on-accent" fontSize="3">Balance</Text><Text color="on-accent" fontFamily="heading" fontWeight="700" fontSize="10">{balance}</Text></YStack>
      </Animated.View>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} style={{ marginTop: 106 }} contentContainerStyle={{ paddingTop: cardHeight + 28, paddingBottom: 30 }}>
        <View style={{ backgroundColor: theme['background-strong'], borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 14 }}>
          {rows.map((r, i) => <XStack key={i} items="center" gap="3" h={62}><View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-3'] }}><Icon name={r.icon} size={18} color={theme['accent-11']} /></View><Text flex={1} fontWeight="600">{r.name}</Text><Text fontVariant={['tabular-nums']}>{r.amount}</Text></XStack>)}
        </View>
      </Animated.ScrollView>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 106, paddingTop: 58, paddingHorizontal: 20, backgroundColor: theme.background }}>
        <XStack justify="space-between" items="center"><Text fontFamily="heading" fontWeight="700" fontSize="7">Wallet</Text><Animated.View style={small}><Text fontWeight="700" fontSize="5" color="accent-11">{balance}</Text></Animated.View></XStack>
      </View>
    </View>
  );
}
