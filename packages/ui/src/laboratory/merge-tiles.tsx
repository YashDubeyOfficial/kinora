/**
 * @title Merge Tiles
 * @category Physics
 * @description Swipe to slide every tile. Two alike become one worth twice as much.
 * @tags game, gesture, layout
 * @keep an id on every tile, so each one slides from where it really was
 */
import { useRef, useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { Heading, mix, readableOn, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

interface Tile {
  id: number;
  x: number;
  y: number;
  n: number;
  /** Slides under the tile it merged into, then leaves. */
  gone?: boolean;
}

export interface MergeTilesProps {
  /** Squares along a side. @default 4 */
  grid?: number;
  onScore?: (score: number) => void;
}

const GAP = 10;
type Way = 'left' | 'right' | 'up' | 'down';

function add(tiles: Tile[], grid: number, id: number, chance = Math.random()): Tile[] {
  const live = tiles.filter((t) => !t.gone);
  const free = Array.from({ length: grid * grid }, (_, i) => [i % grid, Math.floor(i / grid)]).filter(([x, y]) => !live.some((t) => t.x === x && t.y === y));
  if (free.length === 0) return tiles;
  const [x, y] = free[Math.floor(Math.random() * free.length)];
  return [...tiles, { id, x, y, n: chance < 0.88 ? 2 : 4 }];
}

function slide(tiles: Tile[], way: Way, grid: number) {
  const flat = way === 'left' || way === 'right';
  const back = way === 'right' || way === 'down';
  const out: Tile[] = [];
  let gained = 0;
  let moved = false;
  for (let line = 0; line < grid; line++) {
    const row = tiles.filter((t) => !t.gone && (flat ? t.y : t.x) === line).sort((a, b) => (back ? -1 : 1) * (flat ? a.x - b.x : a.y - b.y));
    let to = 0;
    for (let i = 0; i < row.length; i++) {
      const k = back ? grid - 1 - to : to;
      const spot = flat ? { x: k, y: line } : { x: line, y: k };
      const [a, b] = [row[i], row[i + 1]];
      if (b && a.n === b.n) {
        out.push({ ...a, ...spot, gone: true }, { ...b, ...spot, n: b.n * 2 });
        gained += b.n * 2;
        moved = true;
        i++;
      } else {
        if (a.x !== spot.x || a.y !== spot.y) moved = true;
        out.push({ ...a, ...spot });
      }
      to++;
    }
  }
  return { tiles: out.sort((a, b) => a.id - b.id), gained, moved };
}

export function MergeTiles({ grid = 4, onScore }: MergeTilesProps) {
  const [size, onLayout] = useStage();
  const next = useRef(3);
  const fresh = () => add(add([], grid, next.current++, 0), grid, next.current++, 0);
  const [game, setGame] = useState(() => ({ tiles: fresh(), score: 0, grid }));
  const board = Math.max(0, Math.min(size.width - 32, size.height - 190, 380));
  const cell = (board - GAP * (grid + 1)) / grid;
  const state = game.grid === grid ? game : { tiles: fresh(), score: 0, grid };
  const play = (way: Way) => {
    const { tiles, gained, moved } = slide(state.tiles, way, grid);
    if (!moved) return;
    setGame({ tiles: add(tiles, grid, next.current++), score: state.score + gained, grid });
    if (gained) onScore?.(state.score + gained);
  };
  const pan = usePanGesture({
    minDistance: 12,
    onDeactivate: (e) => {
      'worklet';
      const flat = Math.abs(e.translationX) > Math.abs(e.translationY);
      scheduleOnRN(play, flat ? (e.translationX > 0 ? 'right' : 'left') : e.translationY > 0 ? 'down' : 'up');
    },
  });
  const over = (['left', 'right', 'up', 'down'] as const).every((way) => !slide(state.tiles, way, grid).moved);
  return (
    <Half>
      <GestureDetector gesture={pan}>
        <YStack flex={1} items="center" justify="center" gap="6" bg="background" onLayout={onLayout}>
          <XStack items="center" justify="space-between" w={board}>
            <YStack>
              <Text color="muted" fontSize="3">{over ? 'No moves left' : 'Score'}</Text>
              <Heading fontSize="8" style={{ fontVariant: ['tabular-nums'] }}>{state.score}</Heading>
            </YStack>
            <Button look="soft" onPress={() => setGame({ tiles: fresh(), score: 0, grid })}>New game</Button>
          </XStack>
          {size.width > 0 ? (
            <View
              w={board}
              h={board}
              rounded="7"
              bg="color-3"
              accessible
              accessibilityLabel={`Board. Score ${state.score}.`}
              accessibilityActions={(['left', 'right', 'up', 'down'] as const).map((name) => ({ name, label: `Slide ${name}` }))}
              onAccessibilityAction={(e: { nativeEvent: { actionName: string } }) => play(e.nativeEvent.actionName as Way)}
            >
              {Array.from({ length: grid * grid }, (_, i) => (
                <View key={i} position="absolute" left={GAP + (i % grid) * (cell + GAP)} top={GAP + Math.floor(i / grid) * (cell + GAP)} w={cell} h={cell} rounded="5" bg="color-4" />
              ))}
              {state.tiles.map((t) => <Piece key={t.id} tile={t} cell={cell} />)}
            </View>
          ) : null}
          <Text color="muted">Swipe to slide the tiles</Text>
        </YStack>
      </GestureDetector>
    </Half>
  );
}

function Piece({ tile, cell }: { tile: Tile; cell: number }) {
  const theme = useTheme();
  const step = Math.log2(tile.n);
  const color = step < 7 ? mix(theme['accent-3'], theme['accent-9'], Math.min(1, (step - 1) / 5)) : mix(theme['accent-9'], theme['chart-2'], Math.min(1, (step - 6) / 4));
  const x = useDerivedValue(() => withSpring(GAP + tile.x * (cell + GAP), spring('snappy')));
  const y = useDerivedValue(() => withSpring(GAP + tile.y * (cell + GAP), spring('snappy')));
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', width: cell, height: cell, zIndex: tile.gone ? 0 : 1 }, style]}>
      {/* A new number means a new key, and that is what makes a merged tile pop. */}
      <Animated.View key={tile.n} entering={ZoomIn.springify().damping(14).stiffness(260)} style={{ flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
        <Text fontFamily="heading" fontWeight="700" color={readableOn(color)} style={{ fontSize: cell * (tile.n < 100 ? 0.42 : tile.n < 1000 ? 0.34 : 0.27), lineHeight: cell * 0.6 }}>{tile.n}</Text>
      </Animated.View>
    </Animated.View>
  );
}
