/**
 * @title Hold to Confirm
 * @category Interface
 * @description A dangerous button that fills while you hold it and drains when you change your mind.
 * @tags button, hold
 * @keep draining faster than it fills
 */
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { spring, Text, useTheme, XStack, YStack } from '../design';

export interface HoldToConfirmProps {
  /** Milliseconds to hold. @default 1200 */
  duration?: number;
  /** @default 'Hold to delete' */
  label?: string;
  onConfirm?: () => void;
}

export function HoldToConfirm({ duration = 1200, label = 'Hold to delete', onConfirm }: HoldToConfirmProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(false);
  const held = useSharedValue(0);
  const scale = useSharedValue(1);
  const confirm = () => {
    setDone(true);
    onConfirm?.();
    setTimeout(() => {
      setDone(false);
      held.value = withTiming(0, { duration: 400 });
    }, 1500);
  };
  const press = () => {
    if (done) return;
    scale.value = withSpring(0.96, spring('quick'));
    held.value = withTiming(1, { duration: duration * (1 - held.value), easing: Easing.linear }, (ok) => {
      'worklet';
      if (!ok) return;
      scale.value = withSequence(withSpring(1.05, spring('quickest')), withSpring(1, spring('superBouncy')));
      scheduleOnRN(confirm);
    });
  };
  const release = () => {
    if (done || held.value >= 1) return;
    scale.value = withSpring(1, spring('bouncy'));
    held.value = withTiming(0, { duration: 320 * held.value });
  };
  const fill = useAnimatedStyle(() => ({ width: held.value * width }));
  const body = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const face = (color: string) => (
    <XStack w={width} h={64} items="center" justify="center" gap="2">
      <Icon name={done ? 'check' : 'trash'} color={color} />
      <Text fontWeight="600" fontSize="5" color={color}>{done ? 'Deleted' : label}</Text>
    </XStack>
  );
  return (
    <YStack flex={1} items="center" justify="center" px="6" bg="background">
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Keep pressing to confirm" onPressIn={press} onPressOut={release} style={{ width: '100%' }}>
        <Animated.View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ height: 64, borderRadius: 32, overflow: 'hidden', backgroundColor: theme['color-3'] }, body]}>
          {face(theme.critical)}
          {/* The same face again in white, only visible where the fill has reached. */}
          <Animated.View style={[StyleSheet.absoluteFill, { right: undefined, overflow: 'hidden', backgroundColor: theme.critical }, fill]}>{face('#ffffff')}</Animated.View>
        </Animated.View>
      </Pressable>
    </YStack>
  );
}
