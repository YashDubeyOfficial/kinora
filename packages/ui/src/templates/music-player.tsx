/**
 * @title Music Player
 * @category Life
 * @description Flick through covers to change the song, and drag along the wave to find your place in it.
 * @tags music, carousel, gesture
 * @keep the wave made of the song's own numbers, filled up to where you are
 */
import { useRef, useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOutUp, useAnimatedReaction, useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { Panes, useWide } from '../components/panes';
import { Heading, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill, useStage } from '../laboratory/kit';
import { Scenery } from '../laboratory/scenery';
import { Coverflow } from '../motion/coverflow';

export interface Song {
  title: string;
  artist: string;
  /** Length in seconds. */
  length: number;
}

const SONGS: Song[] = [
  { title: 'Paper Lanterns', artist: 'The Low Tides', length: 214 },
  { title: 'Slow Elevator', artist: 'Mira Okafor', length: 187 },
  { title: 'Salt & Static', artist: 'Harbour Radio', length: 243 },
  { title: 'Nine Bridges', artist: 'Teo Lind Trio', length: 201 },
  { title: 'Warm Machines', artist: 'Night Garden', length: 268 },
];
const BARS = 56;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export interface MusicPlayerProps {
  songs?: Song[];
  onPlay?: (song: Song, playing: boolean) => void;
}

export function MusicPlayer({ songs = SONGS, onPlay }: MusicPlayerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const [at, setAt] = useState(0);
  // Moving the covers from a button means starting the carousel again at the new place.
  const [jump, setJump] = useState({ key: 0, to: 0 });
  const [playing, setPlaying] = useState(false);
  const [loved, setLoved] = useState<Record<number, boolean>>({ 0: true });
  const [second, setSecond] = useState(0);
  const part = useSharedValue(0.18);
  const held = useSharedValue(0);
  const live = useSharedValue(0);
  const count = useRef(0);
  const song = songs[at];
  const change = (i: number) => {
    setAt(i);
    part.value = 0;
  };
  const skip = (by: number) => {
    const to = (at + by + songs.length) % songs.length;
    count.current += 1;
    setJump({ key: count.current, to });
    change(to);
  };
  const toggle = () => {
    setPlaying(!playing);
    live.value = withSpring(playing ? 0 : 1, spring('medium'));
    onPlay?.(song, !playing);
  };
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (!playing || held.value > 0.5) return;
    part.value += Math.min(60, timeSincePreviousFrame ?? 16) / 1000 / song.length;
    if (part.value < 1) return;
    part.value = 0;
    scheduleOnRN(skip, 1);
  });
  useAnimatedReaction(
    () => Math.floor(part.value * song.length),
    (now, was) => {
      if (now !== was) scheduleOnRN(setSecond, now);
    },
  );
  return (
    <View flex={1} bg="background">
      <Panes
        fill
        first={
          <YStack flex={1} overflow="hidden" style={{ paddingLeft: insets.left, paddingTop: insets.top + 14 }}>
            <XStack px="5" justify="center" h={40} items="center"><Text color="muted">Playing from Late Drive</Text></XStack>
            <View flex={1} justify="center">
              <Coverflow key={jump.key} data={songs} initial={jump.to} onIndexChange={change} itemWidth={250} itemHeight={250} spacing={52} renderItem={(s, i) => <View key={s.title} flex={1} rounded="7" overflow="hidden"><Scenery index={i} /></View>} />
            </View>
          </YStack>
        }
        second={
          <YStack flex={wide ? 1 : undefined} items="center" justify="center" style={{ paddingRight: insets.right, paddingBottom: insets.bottom + (wide ? 0 : 34) }}>
            <YStack px="6" gap="6" w="100%" maxW={520}>
              <XStack items="center" justify="space-between" h={62}>
                <Animated.View key={at} entering={FadeInDown.springify().damping(18)} exiting={FadeOutUp.duration(120)} style={{ flex: 1 }}>
                  <Heading numberOfLines={1}>{song.title}</Heading>
                  <Text color="muted" fontSize="5">{song.artist}</Text>
                </Animated.View>
                <PressScale to={0.8} onPress={() => setLoved((l) => ({ ...l, [at]: !l[at] }))} accessibilityRole="button" accessibilityLabel="Love this song" aria-selected={!!loved[at]} hitSlop={10}>
                  <Icon name="heart" size={28} filled={!!loved[at]} color={loved[at] ? 'accent-9' : 'color'} />
                </PressScale>
              </XStack>
              <Wave seed={at} part={part} held={held} live={live} label={`${clock(second)} of ${clock(song.length)}`} />
              <XStack justify="space-between" mt="-3">
                {[clock(second), `-${clock(song.length - second)}`].map((t, i) => <Text key={i} fontSize="3" color="muted" fontVariant={['tabular-nums']}>{t}</Text>)}
              </XStack>
              <XStack items="center" justify="center" gap="6">
                <Round icon="previous" label="Song before" onPress={() => (second > 4 ? (part.value = 0) : skip(-1))} />
                <PressScale to={0.9} onPress={toggle} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'}>
                  <View w={84} h={84} rounded="full" bg="accent-9" items="center" justify="center"><Icon name={playing ? 'pause' : 'play'} size={36} filled={!playing} color={theme['on-accent']} strokeWidth={playing ? 3.4 : 2} /></View>
                </PressScale>
                <Round icon="next" label="Next song" onPress={() => skip(1)} />
              </XStack>
            </YStack>
          </YStack>
        }
      />
    </View>
  );
}

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressScale to={0.86} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <View w={60} h={60} rounded="full" bg="color-3" items="center" justify="center"><Icon name={icon} size={26} filled /></View>
    </PressScale>
  );
}

type Shared = ReturnType<typeof useSharedValue<number>>;

function Wave({ seed, part, held, live, label }: { seed: number; part: Shared; held: Shared; live: Shared; label: string }) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSharedValue(0);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (live.value > 0.001) time.value += Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
  });
  const levels = Array.from({ length: BARS }, (_, i) => {
    const k = i / BARS;
    const swell = 0.35 + 0.65 * Math.abs(Math.sin(k * 7 + seed * 1.9)) * (0.55 + 0.45 * Math.sin(k * 3.1 + seed));
    return Math.min(1, 0.14 + swell * (0.5 + 0.5 * Math.abs(Math.sin(i * 12.9 + seed * 5.3))));
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      held.value = withSpring(1, spring('quick'));
      part.value = Math.max(0, Math.min(0.999, e.x / Math.max(1, size.width)));
    },
    onUpdate: (e) => {
      'worklet';
      part.value = Math.max(0, Math.min(0.999, e.x / Math.max(1, size.width)));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('bouncy'));
    },
  });
  const [on, off] = [Skia.Color(theme['accent-9']), Skia.Color(theme['color-6'])];
  const picture = useDerivedValue(() => {
    const [p, h, l, t] = [part.value, held.value, live.value, time.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const gap = size.width / BARS;
      paint.setStrokeCap(1);
      paint.setStrokeWidth(Math.max(1, gap * 0.56));
      levels.forEach((level, i) => {
        const x = (i + 0.5) * gap;
        const away = Math.abs((i + 0.5) / BARS - p);
        // Bars near the finger stand up, and all of them breathe while it plays.
        const tall = size.height * 0.36 * level * (0.82 + 0.18 * l * Math.sin(t * 7 + i * 0.8) + 0.45 * h * Math.exp(-(away * away) * 260));
        paint.setColor((i + 0.5) / BARS <= p ? on : off);
        canvas.drawLine(x, size.height / 2 - tall, x, size.height / 2 + tall, paint);
      });
    });
  });
  return (
    <GestureDetector gesture={pan}>
      <RNView
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Place in the song"
        aria-valuetext={label}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          part.value = Math.max(0, Math.min(0.999, part.value + (e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05)));
        }}
        onLayout={onLayout}
        style={{ height: 84 }}
      >
        <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView>
      </RNView>
    </GestureDetector>
  );
}
