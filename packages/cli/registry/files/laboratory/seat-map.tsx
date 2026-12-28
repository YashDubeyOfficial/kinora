/**
 * @title Seat Map
 * @category Interface
 * @description Curved rows facing a glowing screen. Tap seats to take them and the total rolls along.
 * @tags booking, layout, commerce
 * @keep every row bending round the same point, as in a real cinema
 */
import { useState } from 'react';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { Button } from '../components/button';
import { PressScale } from '../components/shared';
import { Half } from '../components/panes';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { Odometer } from '../motion/odometer';
import { useStage } from './kit';

export interface SeatMapProps {
  /** @default 7 */
  rows?: number;
  /** @default 9 */
  seats?: number;
  /** @default 12 */
  price?: number;
  onBook?: (seats: string[]) => void;
}

const taken = (r: number, s: number) => Math.abs(Math.sin(r * 12.7 + s * 5.31) * 41.7) % 1 > 0.68;

export function SeatMap({ rows = 7, seats = 9, price = 12, onBook }: SeatMapProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [mine, setMine] = useState<string[]>([]);
  const [booked, setBooked] = useState<string[]>([]);
  const cell = Math.min((size.width - 40) / seats, 40, (size.height * 0.5) / rows);
  const toggle = (id: string) => setMine((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const book = () => {
    onBook?.(mine);
    setBooked([...booked, ...mine]);
    setMine([]);
  };
  return (
    <Half>
      <YStack flex={1} bg="background" items="center" justify="center" gap="6" onLayout={onLayout}>
        <YStack items="center" gap="2">
          <View w={cell * seats * 0.86} h={10} rounded="full" bg="accent-9" style={{ boxShadow: `0 14px 44px 6px ${theme['accent-6']}` }} />
          <Text fontSize="2" color="muted">Screen</Text>
        </YStack>
        <View w={cell * seats} h={(rows + 1) * cell * 1.08}>
          {size.width > 0 ? Array.from({ length: rows * seats }, (_, i) => {
            const [r, s] = [Math.floor(i / seats), i % seats];
            const k = s - (seats - 1) / 2;
            const id = `${String.fromCharCode(65 + r)}${s + 1}`;
            // Seats drop as they near the ends and turn to face the middle.
            return (
              <View key={id} style={{ position: 'absolute', left: s * cell, top: r * cell * 1.08 + (1 - (k / seats) ** 2 * 4) * cell * 0.9, width: cell, height: cell, transform: [{ rotateZ: `${k * 2.6}deg` }] }}>
                <Animated.View entering={ZoomIn.delay(r * 45 + Math.abs(k) * 22).springify().damping(15)} style={{ flex: 1 }}>
                  <Seat id={id} cell={cell} state={booked.includes(id) || taken(r, s) ? 'taken' : mine.includes(id) ? 'mine' : 'free'} price={price} onPress={() => toggle(id)} />
                </Animated.View>
              </View>
            );
          }) : null}
        </View>
        <XStack items="center" justify="space-between" w={Math.min(size.width - 40, 400)}>
          <YStack>
            <Text fontSize="3" color="muted" numberOfLines={1}>{mine.length ? mine.join(', ') : 'Pick your seats'}</Text>
            <Odometer value={mine.length * price} size={32} format={(v) => `$${v}`} />
          </YStack>
          <Button size="lg" disabled={!mine.length} onPress={book}>Book</Button>
        </XStack>
      </YStack>
    </Half>
  );
}

function Seat({ id, cell, state, price, onPress }: { id: string; cell: number; state: 'free' | 'mine' | 'taken'; price: number; onPress: () => void }) {
  const theme = useTheme();
  const on = useDerivedValue(() => withSpring(state === 'mine' ? 1 : 0, spring('superBouncy')));
  const fill = useAnimatedStyle(() => ({ opacity: Math.min(1, on.value * 1.6), transform: [{ scale: 0.4 + on.value * 0.6 }] }));
  const shape = { borderTopLeftRadius: cell * 0.34, borderTopRightRadius: cell * 0.34, borderBottomLeftRadius: cell * 0.16, borderBottomRightRadius: cell * 0.16 };
  return (
    <PressScale to={0.82} disabled={state === 'taken'} onPress={onPress} accessibilityRole="button" accessibilityLabel={`Seat ${id}, ${state === 'taken' ? 'taken' : `$${price}`}`} aria-selected={state === 'mine'} aria-disabled={state === 'taken'} style={{ flex: 1, padding: cell * 0.1 }}>
      <View flex={1} bg={state === 'taken' ? 'color-3' : 'accent-4'} style={shape} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: cell * 0.1, left: cell * 0.1, right: cell * 0.1, bottom: cell * 0.1, backgroundColor: theme['accent-9'] }, shape, fill]} />
    </PressScale>
  );
}
