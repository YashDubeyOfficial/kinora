/**
 * @title Snap Chips
 * @category Interaction
 * @description Chips of different widths that always stop with one in the center, under a frame that fits it.
 * @tags scroll, snap, picker
 * @keep the frame changing width between two chips
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, useTheme } from '../design';
import { snapList, snapStop } from './snap';

export interface SnapChipsProps {
  /** @default eight moods */
  items?: string[];
  onValueChange?: (index: number) => void;
}

const ITEMS = ['All', 'Quiet mornings', 'Jazz', 'Rain', 'Long drives', 'Piano', 'Late night study', 'Sea'];

export function SnapChips({ items = ITEMS, onValueChange }: SnapChipsProps) {
  const theme = useTheme();
  const [room, setRoom] = useState(0);
  const [widths, setWidths] = useState<Record<number, number>>({});
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });
  const all = items.map((_, i) => widths[i] ?? 0);
  const ready = room > 0 && all.every(Boolean);
  // Where the list has to be for each chip to sit in the center.
  let edge = -all[0] / 2;
  const stops = all.map((w) => {
    const center = edge + w / 2;
    edge += w;
    return center;
  });
  useAnimatedReaction(() => (ready ? stops.reduce((best, s, i) => (Math.abs(s - x.value) < Math.abs(stops[best] - x.value) ? i : best), 0) : 0), (now, before) => {
    if (now !== before && before !== null && onValueChange) scheduleOnRN(onValueChange, now);
  });
  const frame = useAnimatedStyle(() => ({ opacity: ready ? 1 : 0, width: ready ? interpolate(x.value, stops, all, 'clamp') : 0 }));
  return (
    <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ height: 60, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', height: 52, borderRadius: 26, backgroundColor: theme['accent-9'] }, frame]} />
      <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} snapToOffsets={ready ? stops : undefined} decelerationRate="fast" showsHorizontalScrollIndicator={false} style={[{ width: '100%' }, snapList('x')]} contentContainerStyle={{ alignItems: 'center', paddingLeft: (room - all[0]) / 2, paddingRight: (room - all[all.length - 1]) / 2 }}>
        {items.map((item, i) => <Chip key={item} label={item} stop={stops[i]} reach={Math.max(40, all[i] / 2)} x={x} onWidth={(w) => setWidths((s) => (s[i] === w ? s : { ...s, [i]: w }))} />)}
      </Animated.ScrollView>
    </View>
  );
}

function Chip({ label, stop, reach, x, onWidth }: { label: string; stop: number; reach: number; x: ReturnType<typeof useSharedValue<number>>; onWidth: (w: number) => void }) {
  const on = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(x.value - stop) / reach) }), [reach, stop]);
  return (
    <View onLayout={(e) => onWidth(e.nativeEvent.layout.width)} style={[{ paddingHorizontal: 22, height: 52, justifyContent: 'center' }, snapStop('center')]}>
      <Text fontWeight="600" fontSize="5">{label}</Text>
      <Animated.View style={[{ position: 'absolute', left: 22 }, on]}><Text fontWeight="600" fontSize="5" color="on-accent">{label}</Text></Animated.View>
    </View>
  );
}
