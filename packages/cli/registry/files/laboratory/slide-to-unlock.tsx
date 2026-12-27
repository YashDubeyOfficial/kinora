/**
 * @title Slide to Unlock
 * @category Interface
 * @description A thumb that has to go the whole way. The label is wiped as it passes, and a short slide springs back.
 * @tags gesture, button
 * @keep the 85% mark, so nobody has to hit the very end
 */
import { useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { GestureDetector } from 'react-native-gesture-handler';
import { Icon } from '../components/icon';
import { spring, Text, useTheme, View, YStack } from '../design';

const H = 68;
const PAD = 6;
const THUMB = H - PAD * 2;

export interface SlideToUnlockProps {
  /** @default 'Slide to pay' */
  label?: string;
  /** @default 'Paid' */
  doneLabel?: string;
  onComplete?: () => void;
}

export function SlideToUnlock({ label = 'Slide to pay', doneLabel = 'Paid', onComplete }: SlideToUnlockProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(false);
  const x = useSharedValue(0);
  const finish = useSharedValue(0);
  const end = Math.max(1, width - H);
  const complete = () => {
    setDone(true);
    onComplete?.();
  };
  const pan = usePanGesture({
    enabled: !done,
    onUpdate: (e) => {
      'worklet';
      x.value = Math.min(end, Math.max(0, e.translationX));
    },
    onDeactivate: (e) => {
      'worklet';
      const far = x.value > end * 0.85 || (x.value > end * 0.5 && e.velocityX > 900);
      x.value = withSpring(far ? end : 0, spring(far ? 'snappy' : 'bouncy'));
      if (!far) return;
      finish.value = withDelay(120, withSpring(1, spring('bouncy')));
      scheduleOnRN(complete);
    },
  });
  const reset = () => {
    setDone(false);
    finish.value = withSpring(0, spring('quick'));
    x.value = withSpring(0, spring('bouncy'));
  };
  const fill = useAnimatedStyle(() => ({ width: x.value + H }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: interpolate(finish.value, [0, 0.5, 1], [1, 1.12, 1]) }] }));
  const text = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, x.value / (end * 0.6)) }));
  const paid = useAnimatedStyle(() => ({ opacity: finish.value, transform: [{ translateY: (1 - finish.value) * 14 }] }));
  return (
    <YStack flex={1} items="center" justify="center" px="5" gap="5" bg="background">
      <View w="100%" h={H} rounded="full" bg="color-3" overflow="hidden" justify="center" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: H / 2, backgroundColor: theme['accent-9'] }, fill]} />
        <Animated.View style={[{ alignSelf: 'center' }, text]}><Text fontWeight="600" color="muted">{label}</Text></Animated.View>
        <Animated.View style={[{ position: 'absolute', alignSelf: 'center' }, paid]}><Text fontWeight="700" color="on-accent">{doneLabel}</Text></Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => { x.value = withSpring(end, spring('snappy')); finish.value = withSpring(1, spring('bouncy')); complete(); }}
            style={[{ position: 'absolute', left: PAD, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: theme['background-strong'], alignItems: 'center', justifyContent: 'center' }, thumb]}>
            <Icon name={done ? 'check' : 'arrow-right'} color="accent-11" />
          </Animated.View>
        </GestureDetector>
      </View>
      <View h={24}>{done ? <Text color="accent-11" fontWeight="600" onPress={reset}>Do it again</Text> : null}</View>
    </YStack>
  );
}
