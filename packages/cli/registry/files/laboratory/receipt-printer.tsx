/**
 * @title Receipt Printer
 * @category Interface
 * @description Prints line by line with the small stops of a real one. Pull the paper down to tear it off.
 * @tags gesture, commerce, layout
 * @keep the stops between lines, because a smooth slide does not feel printed
 */
import { useEffect, useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

export interface ReceiptPrinterProps {
  /** @default 'Corner Bakery' */
  shop?: string;
  items?: { name: string; price: number }[];
  /** @default '$' */
  currency?: string;
  onTear?: () => void;
}

const ITEMS = [
  { name: 'Rye loaf', price: 6.5 },
  { name: 'Butter croissant', price: 3.8 },
  { name: 'Cardamom bun', price: 4.2 },
  { name: 'Flat white', price: 4 },
  { name: 'Orange juice', price: 3.5 },
];
const [WIDE, ROW, TOOTH] = [250, 34, 10];

export function ReceiptPrinter({ shop = 'Corner Bakery', items = ITEMS, currency = '$', onTear }: ReceiptPrinterProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [number, setNumber] = useState(1);
  const tall = 86 + (items.length + 2) * ROW + 34;
  const out = useSharedValue(0);
  const pull = useSharedValue({ x: 0, y: 0 });
  const gone = useSharedValue(0);
  const light = useSharedValue(0);
  const total = items.reduce((sum, i) => sum + i.price, 0);
  const money = (n: number) => `${currency}${n.toFixed(2)}`;
  useEffect(() => {
    out.value = 0;
    gone.value = 0;
    pull.value = { x: 0, y: 0 };
    // One quick feed and a short rest for each line.
    const steps = items.length + 6;
    out.value = withDelay(500, withSequence(...Array.from({ length: steps }, (_, i) => withDelay(i ? 85 : 0, withTiming((i + 1) / steps, { duration: 120, easing: Easing.out(Easing.quad) })))));
    light.value = withSequence(withTiming(1, { duration: 200 }), withDelay(500 + steps * 205, withTiming(0, { duration: 300 })));
  }, [gone, items.length, light, number, out, pull]);
  const next = () => {
    onTear?.();
    setNumber((n) => n + 1);
  };
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      if (gone.value > 0 || out.value < 1) return;
      // The paper resists before it gives.
      pull.value = { x: e.translationX * 0.3, y: Math.max(0, e.translationY) * 0.35 };
      if (e.translationY < 130) return;
      gone.value = 0.0001;
      gone.value = withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) }, (done) => {
        'worklet';
        if (done) scheduleOnRN(next);
      });
    },
    onFinalize: () => {
      'worklet';
      if (gone.value === 0) pull.value = withSpring({ x: 0, y: 0 }, spring('bouncy'));
    },
  });
  const paper = useAnimatedStyle(() => ({ transform: [{ translateX: pull.value.x * (1 + gone.value * 3) }, { translateY: -(tall + TOOTH) * (1 - out.value) + pull.value.y + gone.value * size.height }, { rotateZ: `${pull.value.x * 0.05 + gone.value * (pull.value.x < 0 ? -16 : 16)}deg` }] }));
  const lamp = useAnimatedStyle(() => ({ opacity: 0.25 + light.value * 0.75 }));
  const top = Math.max(110, (size.height - tall) / 2 - 20);
  const teeth = Math.floor(WIDE / TOOTH);
  return (
    <GestureDetector gesture={pan}>
      <RNView accessible accessibilityLabel={`Receipt number ${number} from ${shop}. Total ${money(total)}. Pull down to tear it off.`} accessibilityActions={[{ name: 'activate', label: 'Tear off' }]} onAccessibilityAction={next} onLayout={onLayout} style={{ flex: 1, backgroundColor: theme['color-3'], overflow: 'hidden' }}>
        <View position="absolute" left={0} right={0} bottom={44} items="center"><Text fontSize="3" color="muted">Pull it down to tear</Text></View>
        <View position="absolute" top={top - 46} left={size.width / 2 - 160} w={320} h={66} rounded="6" bg="color-12" />
        <View position="absolute" top={top} left={0} right={0} bottom={0} overflow="hidden" items="center">
          <Animated.View style={[{ width: WIDE }, paper]}>
            <YStack h={tall} px="4" bg="#ffffff">
              <YStack h={86} items="center" justify="center"><Text fontFamily="heading" fontWeight="700" fontSize="6" color="#1c1a19">{shop}</Text><Text fontSize="2" color="#7a7471">{`Order ${String(number).padStart(4, '0')}`}</Text></YStack>
              {items.map((i) => <Line key={i.name} name={i.name} price={money(i.price)} />)}
              <View my={ROW / 2 - 1} h={2} borderTopWidth={2} borderStyle="dashed" borderColor="#cfc9c6" />
              <Line name="Total" price={money(total)} strong />
              <Text text="center" fontSize="2" color="#7a7471" mt="1">Thank you. See you tomorrow</Text>
            </YStack>
            <XStack h={TOOTH} overflow="hidden">{Array.from({ length: teeth }, (_, i) => <View key={i} w={TOOTH} h={TOOTH} mt={-TOOTH / 2} bg="#ffffff" style={{ transform: [{ rotateZ: '45deg' }, { scale: 0.75 }] }} />)}</XStack>
          </Animated.View>
        </View>
        <View position="absolute" top={top - 46} left={size.width / 2 - 160} w={320} h={46} bg="color-12" style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
          <Animated.View style={[{ position: 'absolute', right: 20, top: 16, width: 10, height: 10, borderRadius: 5, backgroundColor: theme['accent-9'] }, lamp]} />
        </View>
        <View position="absolute" top={top - 4} left={size.width / 2 - 138} w={276} h={8} rounded="full" bg="#000000" />
      </RNView>
    </GestureDetector>
  );
}

function Line({ name, price, strong }: { name: string; price: string; strong?: boolean }) {
  return (
    <XStack h={ROW} items="center" justify="space-between">
      <Text fontSize={strong ? '5' : '3'} fontWeight={strong ? '700' : '400'} color="#1c1a19">{name}</Text>
      <Text fontSize={strong ? '5' : '3'} fontWeight={strong ? '700' : '500'} color="#1c1a19" fontVariant={['tabular-nums']}>{price}</Text>
    </XStack>
  );
}
