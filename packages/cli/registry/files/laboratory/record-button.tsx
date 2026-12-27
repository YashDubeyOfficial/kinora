/**
 * @title Record Button
 * @category Interface
 * @description Starts as a dot, becomes a square, and draws your voice as it goes.
 * @tags audio, morph
 * @keep bars entering from the right at the same rate the timer runs
 */
import { useEffect, useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import Animated, { useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import { PressScale } from '../components/shared';
import { spring, Text, useTheme, View, YStack } from '../design';
import { paintPicture, PictureFill, useStage } from './kit';

export interface RecordButtonProps {
  /** Loudness from 0 to 1. Leave it out for a made-up voice. */
  level?: () => number;
}

export function RecordButton({ level }: RecordButtonProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [on, setOn] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const morph = useSharedValue(0);
  const heard = useSharedValue(0);
  const bars = useSharedValue<number[]>([]);
  const slide = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    const from = Date.now();
    const timer = setInterval(() => {
      setSeconds((Date.now() - from) / 1000);
      if (level) heard.value = level();
    }, 60);
    return () => clearInterval(timer);
  }, [on, level, heard]);
  const live = !!level;
  useFrameCallback(({ timeSincePreviousFrame, timeSinceFirstFrame }) => {
    if (morph.value < 0.5) return;
    slide.value += (timeSincePreviousFrame ?? 16) / 70;
    if (slide.value < 1) return;
    slide.value %= 1;
    const t = timeSinceFirstFrame / 1000;
    const phrase = Math.max(0, Math.sin(t * 1.9) + 0.35);
    const loud = live ? heard.value : Math.min(1, 0.08 + phrase * (0.3 + Math.random() * 0.5));
    bars.value = [...bars.value.slice(-70), loud];
  });
  const toggle = () => {
    morph.value = withSpring(on ? 0 : 1, spring('bouncy'));
    if (!on) {
      bars.value = [];
      setSeconds(0);
    }
    setOn(!on);
  };
  const ink = Skia.Color(theme['accent-9']);
  const picture = useDerivedValue(() => {
    const list = bars.value;
    const s = slide.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(3.4);
      paint.setColor(ink);
      const mid = size.height / 2;
      for (let i = 0; i < list.length; i++) {
        const x = size.width - 14 - (list.length - 1 - i + s) * 7;
        if (x < 0) continue;
        paint.setAlphaf(Math.min(1, x / 90));
        const h = list[i] * mid * 0.86;
        canvas.drawLine(x, mid - h, x, mid + h, paint);
      }
    });
  });
  const dot = useAnimatedStyle(() => ({ width: 66 - morph.value * 34, height: 66 - morph.value * 34, borderRadius: 33 - morph.value * 25 }));
  return (
    <YStack flex={1} items="center" justify="center" gap="6" bg="background">
      <Text fontFamily="heading" fontSize="11" fontWeight="700" fontVariant={['tabular-nums']}>{`${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`}</Text>
      <View w="100%" h={130} onLayout={onLayout}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</View>
      <PressScale onPress={toggle} accessibilityRole="button" accessibilityLabel={on ? 'Stop recording' : 'Start recording'}>
        <View w={86} h={86} rounded="full" borderWidth={4} borderColor="color-6" items="center" justify="center">
          <Animated.View style={[{ backgroundColor: theme.critical }, dot]} />
        </View>
      </PressScale>
      <Text color="muted">{on ? 'Tap to stop' : 'Tap to record'}</Text>
    </YStack>
  );
}
