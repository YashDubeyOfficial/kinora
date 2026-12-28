/**
 * @title Color Tags
 * @category Interaction
 * @description Pick a color and tap a task. A splash of it spreads from the spot you touched.
 * @tags color, layout, tasks
 * @keep the splash starting under the finger
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { PressScale } from '../components/shared';
import { ease, readableOn, spring, Text, useSeriesColors, useTheme, XStack, YStack } from '../design';

export interface ColorTagsProps {
  /** @default five tasks */
  tasks?: string[];
  /** @default the first five series colors */
  colors?: string[];
  onChange?: (tags: Record<string, string>) => void;
}

const TASKS = ['Sketch the poster', 'Reply to Omar', 'Fix the gate', 'Order film', 'Plan Sunday'];

export function ColorTags({ tasks = TASKS, colors, onChange }: ColorTagsProps) {
  const series = useSeriesColors();
  const palette = colors ?? series.slice(0, 5);
  const [pick, setPick] = useState(0);
  const [tags, setTags] = useState<Record<string, string>>({});
  const tag = (task: string) => {
    const next = { ...tags, [task]: palette[pick] };
    setTags(next);
    onChange?.(next);
  };
  return (
    <YStack gap="5">
      <XStack justify="center" gap="3" accessibilityRole="radiogroup">{palette.map((c, i) => <Dot key={c} color={c} on={i === pick} label={`Color ${i + 1}`} onPress={() => setPick(i)} />)}</XStack>
      <YStack gap="2">{tasks.map((t) => <Task key={t} label={t} color={tags[t]} onPress={() => tag(t)} />)}</YStack>
    </YStack>
  );
}

function Dot({ color, on, label, onPress }: { color: string; on: boolean; label: string; onPress: () => void }) {
  const style = useAnimatedStyle(() => ({ borderRadius: withSpring(on ? 14 : 22, spring('bouncy')), transform: [{ scale: withSpring(on ? 1.12 : 0.82, spring('bouncy')) }, { rotate: withSpring(on ? '45deg' : '0deg', spring('bouncy')) }] }), [on]);
  return <PressScale accessibilityRole="radio" aria-checked={on} accessibilityLabel={label} onPress={onPress}><Animated.View style={[{ width: 44, height: 44, backgroundColor: color }, style]} /></PressScale>;
}

function Task({ label, color, onPress }: { label: string; color?: string; onPress: () => void }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [under, setUnder] = useState<string>();
  const x = useSharedValue(0);
  const t = useSharedValue(0);
  const splash = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - width }, { scale: t.value }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} onPress={(e) => { setUnder(color); x.value = e.nativeEvent.locationX ?? width / 2; t.value = 0; t.value = withTiming(1, { duration: 480, easing: ease.out }); onPress(); }} style={{ height: 58, borderRadius: 18, overflow: 'hidden', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: under ?? theme['color-3'] }}>
      {color ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 29 - width, width: width * 2, height: width * 2, borderRadius: width, backgroundColor: color }, splash]} /> : null}
      <View pointerEvents="none"><Text fontWeight="600" fontSize="5" color={color ? readableOn(color) : 'color'}>{label}</Text></View>
    </Pressable>
  );
}
