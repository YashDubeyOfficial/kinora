/**
 * @title Letter Input
 * @category Pickers
 * @description What you type lands letter by letter in large type, and leaves the same way.
 * @tags text, input, layout
 * @keep the real text field underneath, so typing, pasting and screen readers all work
 */
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput } from 'react-native';
import Animated, { FadeOutDown, LinearTransition, useAnimatedStyle, ZoomInEasyUp } from 'react-native-reanimated';
import { Text, useTheme, View, YStack } from '../design';
import { useLoop } from './loop';

export interface LetterInputProps {
  /** @default 'Your name' */
  placeholder?: string;
  /** @default 'Kin' */
  initial?: string;
  /** @default 14 */
  maxLength?: number;
  onChangeText?: (text: string) => void;
}

const move = LinearTransition.springify().damping(17).stiffness(230);

export function LetterInput({ placeholder = 'Your name', initial = 'Kin', maxLength = 14, onChangeText }: LetterInputProps) {
  const theme = useTheme();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState(initial);
  const [focus, setFocus] = useState(false);
  const t = useLoop(1000);
  const caret = useAnimatedStyle(() => ({ opacity: focus && t.value < 0.55 ? 1 : 0 }), [focus]);
  return (
    <Pressable onPress={() => field.current?.focus()}>
      <YStack gap="2">
        <Text color="muted">{placeholder}</Text>
        <View flexDirection="row" flexWrap="wrap" items="center" minH={58} borderBottomWidth={2} borderBottomColor={focus ? 'accent-9' : 'border-color'} aria-hidden>
          {[...text].map((c, i) => <Animated.View key={i} layout={move} entering={ZoomInEasyUp.springify().damping(13).stiffness(220)} exiting={FadeOutDown.duration(130)}><Text fontFamily="heading" fontWeight="700" style={{ fontSize: 40, lineHeight: 52 }}>{c === ' ' ? '\u00a0' : c}</Text></Animated.View>)}
          <Animated.View layout={move} style={[{ width: 3, height: 40, marginLeft: 3, borderRadius: 2, backgroundColor: theme['accent-9'] }, caret]} />
        </View>
      </YStack>
      <TextInput ref={field} value={text} maxLength={maxLength} accessibilityLabel={placeholder} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onChangeText={(next) => { setText(next); onChangeText?.(next); }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 58, opacity: 0.01, fontSize: 40 }} />
    </Pressable>
  );
}
