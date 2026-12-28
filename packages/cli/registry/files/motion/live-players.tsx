/**
 * @title Live Players
 * @category Interaction
 * @description Add a player and a new seat pops in while the others shuffle round the table.
 * @tags layout, stepper, spring
 * @keep everyone sharing the circle evenly at every count
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Avatar } from '../components/avatar';
import { Stepper } from '../components/stepper';
import { spring, Text, useTheme, YStack } from '../design';

export interface LivePlayersProps {
  /** @default eight names */
  names?: string[];
  /** @default 3 */
  initial?: number;
  /** @default 260 */
  size?: number;
  onValueChange?: (count: number) => void;
}

const NAMES = ['Noor Aziz', 'Leo Marsh', 'Ines Ford', 'Omar Bell', 'Tess Lund', 'Ravi Stone', 'Maya Cole', 'Finn Doyle'];

export function LivePlayers({ names = NAMES, initial = 3, size = 260, onValueChange }: LivePlayersProps) {
  const theme = useTheme();
  const [count, setCount] = useState(initial);
  return (
    <YStack items="center" gap="6">
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: size * 0.56, height: size * 0.56, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-4'], borderWidth: 6, borderColor: theme['accent-6'] }}><Text fontFamily="heading" fontWeight="700" fontSize="8" color="accent-11">{count}</Text><Text fontSize="3" color="accent-11">playing</Text></View>
        {names.slice(0, count).map((name, i) => <Seat key={name} name={name} turn={i / count} radius={size * 0.41} />)}
      </View>
      <Stepper value={count} min={1} max={names.length} onValueChange={(n) => { setCount(n); onValueChange?.(n); }} />
    </YStack>
  );
}

function Seat({ name, turn, radius }: { name: string; turn: number; radius: number }) {
  const place = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(`${turn * 360}deg`, spring('bouncy')) }, { translateY: -radius }] }), [radius, turn]);
  const upright = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(`${-turn * 360}deg`, spring('bouncy')) }] }), [turn]);
  return <Animated.View style={[{ position: 'absolute' }, place]}><Animated.View style={upright}><Animated.View entering={ZoomIn.springify().damping(11)} exiting={ZoomOut.duration(140)}><Avatar name={name} /></Animated.View></Animated.View></Animated.View>;
}
