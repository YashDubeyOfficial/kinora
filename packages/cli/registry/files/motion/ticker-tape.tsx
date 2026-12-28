/**
 * @title Ticker Tape
 * @category Interaction
 * @description Prices run past in a strip. Tap it and the strip opens into a list with small charts.
 * @tags marquee, layout, chart
 * @keep the strip and the list being one card
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Text, useTheme, XStack } from '../design';
import { Marquee } from './marquee';

export interface TickerTapeProps {
  /** @default five made-up companies */
  items?: { name: string; price: number; change: number; trend: number[] }[];
}

const ITEMS = ['Fern', 'Orbit', 'Cobble', 'Lumen', 'Quill'].map((name, i) => ({ name, price: 42 + i * 37.4, change: [1.8, -0.7, 3.2, -2.1, 0.4][i], trend: Array.from({ length: 12 }, (_, k) => Math.sin(k * 0.8 + i * 2) + (k / 6) * [1, -0.6, 1.4, -1.2, 0.3][i]) }));

export function TickerTape({ items = ITEMS }: TickerTapeProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const tone = (n: number) => (n < 0 ? 'critical' : 'accent-11');
  const sign = (n: number) => `${n < 0 ? '' : '+'}${n.toFixed(1)}%`;
  return (
    <Animated.View layout={LinearTransition.springify().damping(19).stiffness(180)} style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: theme['color-3'] }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Prices" aria-expanded={open} onPress={() => setOpen(!open)} style={{ paddingVertical: 14 }}>
        {open ? (
          <View style={{ paddingHorizontal: 18 }}>
            {items.map((s, i) => (
              <Animated.View key={s.name} entering={FadeInDown.delay(i * 50).springify().damping(16)}>
                <XStack items="center" gap="3" py="2.5"><Text flex={1} fontWeight="600" fontSize="5">{s.name}</Text><Spark data={s.trend} color={s.change < 0 ? theme.critical : theme['accent-9']} /><View style={{ width: 74, alignItems: 'flex-end' }}><Text fontWeight="600" fontVariant={['tabular-nums']}>{s.price.toFixed(2)}</Text><Text fontSize="2" color={tone(s.change)}>{sign(s.change)}</Text></View></XStack>
              </Animated.View>
            ))}
          </View>
        ) : (
          <Animated.View entering={FadeIn} exiting={FadeOut.duration(90)}>
            <Marquee speed={46} gap={26}><XStack gap={26}>{items.map((s) => <XStack key={s.name} gap="2" items="center"><Text fontWeight="600">{s.name}</Text><Text color={tone(s.change)} fontVariant={['tabular-nums']}>{sign(s.change)}</Text></XStack>)}</XStack></Marquee>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

function Spark({ data, color }: { data: number[]; color: string }) {
  const [low, high] = [Math.min(...data), Math.max(...data)];
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${2 + (i / (data.length - 1)) * 66} ${25 - ((v - low) / (high - low || 1)) * 22}`).join('');
  return <Svg width={70} height={28}><Path d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>;
}
