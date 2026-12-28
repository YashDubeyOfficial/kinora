/**
 * @title Mood Slider
 * @category Controls
 * @description One face, every mood between dreadful and great. Drag anywhere to change how it feels.
 * @tags skia, slider, morph
 * @keep one number bending the mouth, the eyes, the brows and the color together
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { interpolateColors, Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Heading, mix, spring, Text, useTheme, YStack } from '../design';
import { paintPicture, PictureFill, useSeconds, useStage } from './kit';

const WORDS = ['Dreadful', 'Not good', 'So-so', 'Pretty good', 'Great'];
const FACE = 250;

export interface MoodSliderProps {
  /** From 0 to 1. @default 0.75 */
  value?: number;
  onChange?: (value: number) => void;
}

export function MoodSlider({ value = 0.75, onChange }: MoodSliderProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [word, setWord] = useState(Math.round(value * 4));
  const time = useSeconds();
  const mood = useSharedValue(value);
  const goal = useSharedValue(value);
  const track = Math.max(1, size.width - 72);
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      goal.value = Math.max(0, Math.min(1, goal.value + e.changeX / track));
      mood.value = withSpring(goal.value, spring('bouncy'));
    },
    onFinalize: () => {
      'worklet';
      if (onChange) scheduleOnRN(onChange, goal.value);
    },
  });
  useAnimatedReaction(
    () => Math.round(goal.value * 4),
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(setWord, now);
    },
  );
  const tones = [theme['chart-6'], mix(theme['chart-6'], theme['chart-2'], 0.5), theme['chart-2']];
  const pages = tones.map((c) => mix(c, theme.background, 0.8));
  const ink = Skia.Color('#1c1714');
  const picture = useDerivedValue(() => {
    const m = mood.value;
    const t = time.value;
    const tone = interpolateColors(Math.max(0, Math.min(1, m)), [0, 0.5, 1], tones);
    return paintPicture((canvas, paint) => {
      'worklet';
      const c = FACE / 2;
      const breathe = Math.sin(t * 2) * 1.5;
      paint.setColor(Float32Array.from(tone));
      canvas.drawCircle(c, c, c - 6 + breathe, paint);
      paint.setColor(ink);
      // A blink every few seconds.
      const wait = t % 3.7;
      const blink = wait < 0.16 ? Math.abs(wait - 0.08) / 0.08 : 1;
      const tall = (13 + m * 8) * blink;
      const y = c - 24 - m * 8;
      for (const side of [-1, 1]) canvas.drawOval(Skia.XYWHRect(c + side * 44 - 10, y - tall, 20, Math.max(3, tall * 2)), paint);
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(8);
      const curve = (m - 0.45) * 78;
      const wide = 40 + Math.abs(m - 0.4) * 34;
      const mouth = c + 46;
      canvas.drawPath(Skia.PathBuilder.Make().moveTo(c - wide, mouth - curve * 0.4).cubicTo(c - wide * 0.55, mouth + curve * 0.75, c + wide * 0.55, mouth + curve * 0.75, c + wide, mouth - curve * 0.4).build(), paint);
      paint.setAlphaf(Math.max(0, Math.min(1, 1 - m * 2.2)));
      paint.setStrokeWidth(7);
      for (const side of [-1, 1]) canvas.drawLine(c + side * 62, y - 26, c + side * 28, y - 38 + (1 - m) * 6 - 6, paint);
    });
  });
  const page = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(mood.value, [0, 0.5, 1], pages) }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: goal.value * track - 18 }], backgroundColor: interpolateColor(goal.value, [0, 0.5, 1], tones) }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Mood"
        aria-valuetext={WORDS[word]}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          goal.value = Math.max(0, Math.min(1, goal.value + (e.nativeEvent.actionName === 'increment' ? 0.25 : -0.25)));
          mood.value = withSpring(goal.value, spring('bouncy'));
        }}
        onLayout={onLayout}
        style={[{ flex: 1 }, page]}
      >
        <YStack flex={1} items="center" justify="center" gap="8">
          <YStack items="center" gap="1"><Text color="muted">How was today?</Text><Heading fontSize="9">{WORDS[word]}</Heading></YStack>
          <RNView style={{ width: FACE, height: FACE }}><RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView></RNView>
          <RNView style={{ width: track, height: 36, justifyContent: 'center' }}>
            <RNView style={{ height: 6, borderRadius: 3, backgroundColor: theme['color-6'] }} />
            <Animated.View style={[{ position: 'absolute', width: 36, height: 36, borderRadius: 18, borderWidth: 4, borderColor: theme.color }, thumb]} />
          </RNView>
        </YStack>
      </Animated.View>
    </GestureDetector>
  );
}
