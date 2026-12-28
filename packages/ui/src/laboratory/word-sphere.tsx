/**
 * @title Word Sphere
 * @category Space
 * @description Words spread over an unseen ball. Spin it, and tap the ones you care about.
 * @tags 3d, text, gesture
 * @keep real text for every word, so it stays sharp and screen readers can reach it
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { Text, useSeriesColors, useTheme, View } from '../design';
import { orbit, Stage, useOrbit, useSeconds, useStage } from './kit';

const WORDS = ['Skia', 'Spring', 'Gesture', 'Shader', 'Canvas', 'Layout', 'Native', 'Motion', 'Worklet', 'Path', 'Blur', 'Color', 'Haptic', 'Scroll', 'Shadow', 'Type', 'Mask', 'Frame', 'Thread', 'Noise', 'Easing', 'Pinch', 'Vector', 'Depth', 'Light', 'Sheet'];

export interface WordSphereProps {
  words?: string[];
  /** Turns by itself at this speed. @default 1 */
  speed?: number;
  onChange?: (picked: string[]) => void;
}

export function WordSphere({ words = WORDS, speed = 1, onChange }: WordSphereProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const { yaw, pitch, pan } = useOrbit(0.3, 0.3);
  const spin = useDerivedValue(() => yaw.value + time.value * 0.16);
  const [picked, setPicked] = useState<string[]>([words[0], words[3]]);
  const toggle = (word: string) => {
    const next = picked.includes(word) ? picked.filter((w) => w !== word) : [...picked, word];
    setPicked(next);
    onChange?.(next);
  };
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={pan} label="Ball of words. Drag to spin it." background={theme.background}>
        {size.width > 0 ? words.map((word, i) => <Word key={word} word={word} index={i} total={words.length} radius={Math.min(size.width * 0.37, size.height * 0.36)} cx={size.width / 2} cy={size.height * 0.47} on={picked.includes(word)} onPress={() => toggle(word)} {...{ spin, pitch }} />) : null}
      </Stage>
      <View pointerEvents="none" position="absolute" left={0} right={0} bottom={44} items="center"><Text fontSize="3" color="muted">{picked.length ? `${picked.length} picked` : 'Tap a word to pick it'}</Text></View>
    </View>
  );
}

function Word({ word, index, total, radius, cx, cy, on, onPress, spin, pitch }: { word: string; index: number; total: number; radius: number; cx: number; cy: number; on: boolean; onPress: () => void; spin: SharedValue<number>; pitch: SharedValue<number> }) {
  const series = useSeriesColors();
  const ink = series[index % series.length];
  const y = 1 - ((index + 0.5) / total) * 2;
  const ring = Math.sqrt(1 - y * y);
  const [x, z] = [Math.cos(index * 2.39996) * ring, Math.sin(index * 2.39996) * ring];
  const style = useAnimatedStyle(() => {
    const [px, py, pz] = orbit(x, y, z, spin.value, pitch.value);
    const near = (1 - pz) / 2;
    return { opacity: 0.14 + near * near * 0.86, zIndex: Math.round(near * 100), transform: [{ translateX: px * radius }, { translateY: py * radius }, { scale: 0.62 + near * 0.62 }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: cx - 60, top: cy - 20, width: 120, height: 40, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={word} aria-selected={on}>
        <View px="2.5" py="1" rounded="full" style={{ backgroundColor: on ? ink : 'transparent' }}><Text fontFamily="heading" fontWeight="700" fontSize="6" style={{ color: on ? '#ffffff' : ink }}>{word}</Text></View>
      </Pressable>
    </Animated.View>
  );
}
