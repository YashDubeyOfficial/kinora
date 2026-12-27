/**
 * @title Bottom Sheet
 * @category Overlays
 * @description A panel you pull up from the bottom. It stops at the heights you set and a hard flick closes it.
 * @tags gesture, spring, overlay
 * @keep the speed of the flick choosing the stop, and the pull resisting above the top stop
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ease, spring, useConfig, useTheme } from '../design';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  /** Heights it stops at, low to high, as shares of the screen. @default [0.45, 0.9] */
  stops?: number[];
  /** Which stop it opens at. @default 0 */
  initial?: number;
  children?: ReactNode;
}

/** Render it last inside the root view of a screen. */
export function BottomSheet({ open, onClose, stops = [0.45, 0.9], initial = 0, children }: BottomSheetProps) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const [height, setHeight] = useState(0);
  const [mounted, setMounted] = useState(open);
  const lift = useSharedValue(0);
  const start = useSharedValue(0);
  const points = stops.map((s) => s * height);
  const top = points[points.length - 1] ?? 0;

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);
  useEffect(() => {
    if (!mounted || height === 0) return;
    if (open) lift.value = withSpring(points[initial] ?? top, spring('medium'));
    else
      lift.value = withTiming(0, { duration: 240, easing: ease.standard }, (done) => {
        'worklet';
        if (done) scheduleOnRN(setMounted, false);
      });
  }, [open, mounted, height]);

  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onActivate: () => {
      'worklet';
      start.value = lift.value;
    },
    onUpdate: (e) => {
      'worklet';
      const raw = start.value - e.translationY;
      lift.value = raw > top ? top + (raw - top) * 0.16 : Math.max(0, raw);
    },
    onDeactivate: (e) => {
      'worklet';
      const aim = lift.value - e.velocityY * 0.16;
      let best = 0;
      for (const p of points) if (Math.abs(p - aim) < Math.abs(best - aim)) best = p;
      if (best === 0) scheduleOnRN(onClose);
      else lift.value = withSpring(best, spring('snappy'));
    },
  });
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: interpolate(lift.value, [0, points[0] || 1], [0, 1], 'clamp') }));
  return (
    <RNView pointerEvents={open ? 'auto' : 'none'} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={[StyleSheet.absoluteFill, { zIndex: 40, overflow: 'hidden' }]}>
      {mounted ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.42)' }, dim]}>
            <Pressable onPress={onClose} accessibilityLabel="Close" style={{ flex: 1 }} />
          </Animated.View>
          <GestureDetector gesture={pan}>
            <Animated.View accessibilityViewIsModal style={[{ position: 'absolute', left: 0, right: 0, top: height, height: height * 1.2, borderTopLeftRadius: tokens.radius['7'], borderTopRightRadius: tokens.radius['7'], backgroundColor: theme['background-strong'], paddingHorizontal: 20, boxShadow: '0 -8px 40px rgba(0, 0, 0, 0.18)' }, sheet]}>
              <RNView style={{ height: 26, alignItems: 'center', justifyContent: 'center' }}>
                <RNView style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: theme['color-6'] }} />
              </RNView>
              {children}
            </Animated.View>
          </GestureDetector>
        </>
      ) : null}
    </RNView>
  );
}
