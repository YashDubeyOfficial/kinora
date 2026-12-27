/**
 * @title Mini Player
 * @category Interface
 * @description A small player at the bottom that grows into a full screen as you drag it up.
 * @tags gesture, layout, music
 * @keep one number from 0 to 1 that drives every part
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { Slider } from '../components/slider';
import { Heading, Paragraph, spring, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

const BAR = 72;
const SONGS = ['Salt and Neon', 'Slow Harbour', 'Paper Moons', 'Third Floor', 'Kite Weather'];

export interface MiniPlayerProps {
  /** @default 'Salt and Neon' */
  title?: string;
  /** @default 'Odd Lanterns' */
  artist?: string;
}

export function MiniPlayer({ title = 'Salt and Neon', artist = 'Odd Lanterns' }: MiniPlayerProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const colors = useSeriesColors();
  const [size, onLayout] = useStage();
  const [playing, setPlaying] = useState(true);
  const [at, setAt] = useState(32);
  const open = useSharedValue(0);
  const start = useSharedValue(0);
  const travel = Math.max(1, size.height - BAR - 60);
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onActivate: () => {
      'worklet';
      start.value = open.value;
    },
    onUpdate: (e) => {
      'worklet';
      open.value = Math.min(1.03, Math.max(-0.03, start.value - e.translationY / travel));
    },
    onDeactivate: (e) => {
      'worklet';
      open.value = withSpring(open.value - e.velocityY / 3000 > 0.5 ? 1 : 0, spring('snappy'));
    },
  });
  const art = Math.min(280, size.width - 80);
  const sheet = useAnimatedStyle(() => {
    const t = open.value;
    return {
      left: interpolate(t, [0, 1], [12, 0]),
      right: interpolate(t, [0, 1], [12, 0]),
      bottom: interpolate(t, [0, 1], [34, 0]),
      height: interpolate(t, [0, 1], [BAR, size.height]),
      borderRadius: interpolate(t, [0, 0.8, 1], [22, 38, 0]),
      backgroundColor: interpolateColor(t, [0, 1], [theme['background-strong'], theme['accent-3']]),
    };
  });
  const cover = useAnimatedStyle(() => {
    const t = Math.max(0, open.value);
    const w = interpolate(t, [0, 1], [48, art]);
    return { width: w, height: w, left: interpolate(t, [0, 1], [12, (size.width - art) / 2]), top: interpolate(t, [0, 1], [12, 110]), borderRadius: interpolate(t, [0, 1], [12, 26]) };
  });
  const small = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0, 0.25], [1, 0], 'clamp') }));
  const big = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.55, 0.95], [0, 1], 'clamp'), transform: [{ translateY: interpolate(open.value, [0, 1], [70, 0]) }] }));
  const list = useAnimatedStyle(() => ({ transform: [{ scale: 1 - Math.max(0, open.value) * 0.07 }], opacity: 1 - Math.max(0, open.value) * 0.6 }));
  const play = (px: number) => (
    <PressScale onPress={() => setPlaying(!playing)} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'}>
      <View w={px} h={px} rounded="full" bg="accent-9" items="center" justify="center"><Icon name={playing ? 'pause' : 'play'} color="on-accent" size={px * 0.42} filled={!playing} /></View>
    </PressScale>
  );
  return (
    <View flex={1} bg="background" overflow="hidden" onLayout={onLayout}>
      <Animated.View style={[{ flex: 1, paddingHorizontal: 20, paddingTop: insets.top + 26, gap: 14 }, list]}>
        <Heading level={2}>Evening mix</Heading>
        {SONGS.map((s, i) => (
          <XStack key={s} items="center" gap="3">
            <View w={50} h={50} rounded="4" bg={colors[i % colors.length]} />
            <YStack flex={1}><Text fontWeight="600">{s}</Text><Text fontSize="3" color="muted">Odd Lanterns</Text></YStack>
            <Text fontSize="3" color="muted">{`3:${12 + i * 9}`}</Text>
          </XStack>
        ))}
      </Animated.View>
      {size.height > 0 ? (
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ position: 'absolute', overflow: 'hidden', borderWidth: 1, borderColor: theme['border-color'] }, sheet]}>
            <Animated.View style={[{ position: 'absolute', left: 74, right: 14, top: 0, height: BAR, flexDirection: 'row', alignItems: 'center' }, small]}>
              <View flex={1} accessibilityRole="button" accessibilityLabel="Open player" onPress={() => { open.value = withSpring(1, spring('snappy')); }}><Text fontWeight="600">{title}</Text><Text fontSize="3" color="muted">{artist}</Text></View>
              {play(42)}
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', overflow: 'hidden', backgroundColor: colors[0] }, cover]}>
              <View position="absolute" top="18%" left="18%" w="64%" h="64%" rounded="full" bg={colors[2]} />
              <View position="absolute" top="50%" left={0} right={0} bottom={0} bg={colors[1]} opacity={0.85} />
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: 28, right: 28, top: 110 + art + 30, gap: 20 }, big]}>
              <YStack gap="1"><Heading level={2}>{title}</Heading><Paragraph fontSize="5">{artist}</Paragraph></YStack>
              <Slider label="Position" value={at} onValueChange={setAt} showBubble={false} />
              <XStack items="center" justify="center" gap="7"><Icon name="previous" size={30} filled />{play(70)}<Icon name="next" size={30} filled /></XStack>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      ) : null}
    </View>
  );
}
