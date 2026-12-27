/**
 * @title Magnify Dock
 * @category Interface
 * @description A row of icons that swells under your finger, or your pointer, and makes room for itself.
 * @tags gesture, hover, dock
 * @keep the width growing with the icon, which is what pushes the neighbours aside
 */
import { useState } from 'react';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../components/icon';
import { Heading, readableOn, spring, Text, useSeriesColors, useTheme, YStack } from '../design';

const APPS: { icon: IconName; label: string }[] = [
  { icon: 'home', label: 'Home' },
  { icon: 'mail', label: 'Mail' },
  { icon: 'camera', label: 'Camera' },
  { icon: 'calendar', label: 'Calendar' },
  { icon: 'pin', label: 'Maps' },
  { icon: 'bag', label: 'Shop' },
];

export interface MagnifyDockProps {
  /** Icon size at rest. @default 40 */
  itemSize?: number;
  /** How much the nearest icon grows. @default 1.6 */
  zoom?: number;
}

export function MagnifyDock({ itemSize = 40, zoom = 1.6 }: MagnifyDockProps) {
  const theme = useTheme();
  const [at, setAt] = useState(0);
  const x = useSharedValue(0);
  const on = useSharedValue(0);
  const step = itemSize + 8;
  const enter = (px: number) => {
    'worklet';
    x.value = px;
    on.value = withSpring(1, spring('snappy'));
  };
  const leave = () => {
    'worklet';
    on.value = withSpring(0, spring('medium'));
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      enter(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.x;
    },
    onFinalize: (e) => {
      'worklet';
      scheduleOnRN(setAt, Math.min(APPS.length - 1, Math.max(0, Math.floor((e.x - 8) / step))));
      leave();
    },
  });
  const hover = useHoverGesture({
    onActivate: (e) => {
      'worklet';
      enter(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.x;
    },
    onDeactivate: () => {
      'worklet';
      leave();
    },
  });
  const gesture = useSimultaneousGestures(pan, hover);
  return (
    <YStack flex={1} items="center" justify="center" gap="9" bg="background">
      <YStack items="center" gap="1">
        <Heading level={2}>{APPS[at].label}</Heading>
        <Text color="muted">Slide along the dock</Text>
      </YStack>
      <GestureDetector gesture={gesture}>
        {/* Fixed width: the icons may spill over, but the touch area stays put. */}
        <Animated.View style={{ width: APPS.length * step + 16, height: itemSize + 24, alignItems: 'center' }}>
          <Animated.View style={{ height: '100%', paddingHorizontal: 12, paddingBottom: 12, borderRadius: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 8, backgroundColor: theme['color-3'], borderWidth: 1, borderColor: theme['border-color'] }}>
            {APPS.map((app, i) => <Item key={app.icon} icon={app.icon} index={i} center={12 + i * step + itemSize / 2} {...{ x, on, itemSize, zoom }} />)}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </YStack>
  );
}

function Item({ icon, index, center, x, on, itemSize, zoom }: { icon: IconName; index: number; center: number; x: SharedValue<number>; on: SharedValue<number>; itemSize: number; zoom: number }) {
  const series = useSeriesColors();
  const scale = useDerivedValue(() => 1 + (zoom - 1) * on.value * Math.exp(-(((x.value - center) / (itemSize * 1.25)) ** 2)));
  const box = useAnimatedStyle(() => ({ width: itemSize * scale.value, height: itemSize * scale.value, borderRadius: itemSize * 0.28 * scale.value }));
  const glyph = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const color = series[index % series.length];
  return (
    <Animated.View accessible accessibilityRole="button" accessibilityLabel={APPS[index].label} style={[{ alignItems: 'center', justifyContent: 'center', backgroundColor: color }, box]}>
      <Animated.View style={glyph}><Icon name={icon} size={itemSize * 0.5} color={readableOn(color)} /></Animated.View>
    </Animated.View>
  );
}
