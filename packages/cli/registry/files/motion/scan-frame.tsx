/**
 * @title Scan Frame
 * @category Interaction
 * @description Four corners hunt around, then snap onto whatever was found. Tap a sign to aim at it.
 * @tags spring, camera, svg
 * @keep the corners overshooting as they lock
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { spring, Text, useSeriesColors } from '../design';

export interface ScanFrameProps {
  /** @default three things to find */
  targets?: { x: number; y: number; size: number; icon: IconName; label: string }[];
  /** Milliseconds before it moves on by itself. @default 2600 */
  hold?: number;
}

const TARGETS: { x: number; y: number; size: number; icon: IconName; label: string }[] = [{ x: 0.3, y: 0.28, size: 104, icon: 'bag', label: 'Corner shop' }, { x: 0.68, y: 0.5, size: 142, icon: 'pin', label: 'Bus stop 12' }, { x: 0.34, y: 0.72, size: 88, icon: 'bell', label: 'Front door' }];

export function ScanFrame({ targets = TARGETS, hold = 2600 }: ScanFrameProps) {
  const series = useSeriesColors();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [at, setAt] = useState(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const s = useSharedValue(220);
  const { x: tx, y: ty, size } = targets[at];
  useEffect(() => {
    if (!room.width) return;
    x.value = withSpring(tx * room.width, spring('medium'));
    y.value = withSpring(ty * room.height, spring('medium'));
    s.value = withSequence(withTiming(size * 1.7, { duration: 260 }), withSpring(size + 26, spring('superBouncy')));
    const timer = setTimeout(() => setAt((n) => (n + 1) % targets.length), hold);
    return () => clearTimeout(timer);
  }, [at, hold, room, s, size, targets.length, tx, ty, x, y]);
  const frame = useAnimatedStyle(() => ({ width: s.value, height: s.value, transform: [{ translateX: x.value - s.value / 2 }, { translateY: y.value - s.value / 2 }] }));
  const corner = { position: 'absolute', width: 34, height: 34, borderColor: '#ffffff' } as const;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#15181d', overflow: 'hidden' }]} onLayout={(e) => setRoom(e.nativeEvent.layout)}>
      {targets.map((t, i) => (
        <Pressable key={t.label} accessibilityRole="button" accessibilityLabel={t.label} onPress={() => setAt(i)} style={{ position: 'absolute', left: t.x * room.width - t.size / 2, top: t.y * room.height - t.size / 2, width: t.size, height: t.size, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: series[i % series.length] }}><Icon name={t.icon} size={t.size * 0.45} color="#ffffff" /></Pressable>
      ))}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, frame]}>
        <View style={[corner, { left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 16 }]} />
        <View style={[corner, { right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 16 }]} />
        <View style={[corner, { left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 16 }]} />
        <View style={[corner, { right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 16 }]} />
        <View style={{ position: 'absolute', left: -60, right: -60, bottom: -36, alignItems: 'center' }}><Text fontWeight="600" color="#ffffff">{targets[at].label}</Text></View>
      </Animated.View>
    </View>
  );
}
