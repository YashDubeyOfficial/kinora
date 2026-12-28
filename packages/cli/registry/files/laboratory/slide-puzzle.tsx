/**
 * @title Slide Puzzle
 * @category Physics
 * @description A picture cut into squares with one missing. Tap a square beside the hole to slide it in.
 * @tags game, layout, spring
 * @keep mixing it up with legal moves only, so it can always be solved
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { spring, Text, View, YStack } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

export interface SlidePuzzleProps {
  /** Squares along a side. @default 3 */
  grid?: number;
  onSolve?: (moves: number) => void;
}

/** `order[spot]` is the piece lying there. The last piece is the hole. */
function shuffled(grid: number) {
  const order = Array.from({ length: grid * grid }, (_, i) => i);
  let hole = order.length - 1;
  let last = -1;
  for (let i = 0; i < grid * grid * 12; i++) {
    const near = beside(hole, grid).filter((n) => n !== last);
    const pick = near[Math.floor(Math.random() * near.length)];
    [order[hole], order[pick]] = [order[pick], order[hole]];
    [last, hole] = [hole, pick];
  }
  return order;
}
const beside = (i: number, grid: number) => [i % grid > 0 ? i - 1 : -1, i % grid < grid - 1 ? i + 1 : -1, i - grid, i + grid].filter((n) => n >= 0 && n < grid * grid);

export function SlidePuzzle({ grid = 3, onSolve }: SlidePuzzleProps) {
  const [size, onLayout] = useStage();
  const [scene, setScene] = useState(0);
  const [game, setGame] = useState(() => ({ order: shuffled(grid), moves: 0, grid }));
  const { order, moves } = game.grid === grid ? game : { order: Array.from({ length: grid * grid }, (_, i) => i), moves: 0 };
  const hole = order.indexOf(grid * grid - 1);
  const solved = order.every((p, i) => p === i);
  const board = Math.floor(Math.max(0, Math.min(size.width - 40, size.height - 220, 360)) / grid) * grid;
  const tap = (piece: number) => {
    const at = order.indexOf(piece);
    if (solved || !beside(hole, grid).includes(at)) return;
    const next = [...order];
    [next[hole], next[at]] = [next[at], next[hole]];
    setGame({ order: next, moves: moves + 1, grid });
    if (next.every((p, i) => p === i)) onSolve?.(moves + 1);
  };
  return (
    <Half>
      <YStack flex={1} items="center" justify="center" gap="7" bg="background" onLayout={onLayout}>
        <YStack items="center" gap="1">
          <Text fontFamily="heading" fontWeight="700" fontSize="8">{solved ? 'There it is' : `${moves} ${moves === 1 ? 'move' : 'moves'}`}</Text>
          <Text color="muted">{solved ? 'Every square is home' : 'Tap a square next to the hole'}</Text>
        </YStack>
        <View w={board} h={board} rounded="6" bg="color-3">
          {size.width > 0 ? order.map((_, piece) => {
            const at = order.indexOf(piece);
            return <Piece key={piece} piece={piece} at={at} cell={board / grid} last={piece === grid * grid - 1} {...{ grid, scene, solved }} onPress={() => tap(piece)} />;
          }) : null}
        </View>
        <Button
          look="soft"
          onPress={() => {
            setScene((s) => s + 1);
            setGame({ order: shuffled(grid), moves: 0, grid });
          }}
        >
          Mix it up
        </Button>
      </YStack>
    </Half>
  );
}

function Piece({ piece, at, grid, cell, scene, solved, last, onPress }: { piece: number; at: number; grid: number; cell: number; scene: number; solved: boolean; last: boolean; onPress: () => void }) {
  const x = useDerivedValue(() => withSpring((at % grid) * cell, spring('snappy')));
  const y = useDerivedValue(() => withSpring(Math.floor(at / grid) * cell, spring('snappy')));
  // Once solved the gaps close and the missing square drops in.
  const gap = useDerivedValue(() => withDelay(solved ? 180 : 0, withSpring(solved ? 0 : 2, spring('medium'))));
  const seen = useDerivedValue(() => (last ? withDelay(solved ? 240 : 0, withSpring(solved ? 1 : 0, spring('bouncy'))) : 1));
  const place = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value), transform: [{ translateX: x.value }, { translateY: y.value }, { scale: last ? 1.5 - seen.value * 0.5 : 1 }] }));
  const face = useAnimatedStyle(() => ({ margin: Math.max(0, gap.value), borderRadius: Math.max(0, gap.value * 5) }));
  return (
    <Animated.View pointerEvents={last ? 'none' : 'auto'} style={[{ position: 'absolute', width: cell, height: cell }, place]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Square ${piece + 1}`} onPress={onPress} style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1, overflow: 'hidden' }, face]}>
          <View position="absolute" w={cell * grid} h={cell * grid} left={-(piece % grid) * cell} top={-Math.floor(piece / grid) * cell}><Scenery index={scene} /></View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
