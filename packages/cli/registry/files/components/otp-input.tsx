/**
 * @title OTP Input
 * @category Inputs
 * @description A one-time code in separate boxes. Digits pop in, a wrong code shakes and a right one ripples across.
 * @tags spring, form
 * @keep one real text field behind the boxes, so paste and autofill work
 */
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { spring, Text, useConfig, useTheme } from '../design';

export interface OtpInputProps {
  value: string;
  onChangeText?: (code: string) => void;
  /** Called once every box is full. */
  onComplete?: (code: string) => void;
  /** Number of digits. @default 6 */
  length?: number;
  /** Set by your check. `wrong` shakes, `right` ripples. @default 'idle' */
  status?: 'idle' | 'wrong' | 'right';
}

export function OtpInput({ value, onChangeText, onComplete, length = 6, status = 'idle' }: OtpInputProps) {
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [focus, setFocus] = useState(false);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (status === 'wrong') shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(9, { duration: 70 }), withTiming(-6, { duration: 70 }), withSpring(0, spring('bouncy')));
  }, [status]);
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const change = (text: string) => {
    const code = text.replace(/\D/g, '').slice(0, length);
    onChangeText?.(code);
    if (code.length === length && code !== value) onComplete?.(code);
  };
  return (
    <Pressable onPress={() => field.current?.focus()} accessible={false}>
      <Animated.View style={[{ flexDirection: 'row', gap: 8, justifyContent: 'center' }, row]}>
        {Array.from({ length }, (_, i) => (
          <Box key={i} digit={value[i]} index={i} active={focus && i === Math.min(value.length, length - 1) && value.length < length} status={status} />
        ))}
      </Animated.View>
      <TextInput
        ref={field}
        value={value}
        onChangeText={change}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        caretHidden
        accessibilityLabel={`${length}-digit code`}
        style={{ position: 'absolute', inset: 0, opacity: 0.01, fontSize: 16 }}
      />
    </Pressable>
  );
}

function Box({ digit, index, active, status }: { digit?: string; index: number; active: boolean; status: OtpInputProps['status'] }) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const hop = useSharedValue(0);
  const blink = useSharedValue(1);
  useEffect(() => {
    if (status === 'right') hop.value = withDelay(index * 55, withSequence(withTiming(1, { duration: 130 }), withSpring(0, spring('superBouncy'))));
  }, [status]);
  useEffect(() => {
    blink.value = active ? withRepeat(withSequence(withTiming(1, { duration: 420 }), withTiming(0, { duration: 260 })), -1, true) : 0;
  }, [active]);
  const box = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * hop.value }] }));
  const caret = useAnimatedStyle(() => ({ opacity: blink.value }));
  const edge = status === 'wrong' ? theme.critical : status === 'right' ? theme.good : active ? theme['accent-9'] : digit ? theme['color-8'] : theme['border-color-hover'];
  return (
    <Animated.View style={[{ width: 44, height: 54, borderRadius: tokens.radius['4'], borderWidth: 1.5, borderColor: edge, backgroundColor: theme['background-strong'], alignItems: 'center', justifyContent: 'center' }, box]}>
      {digit ? (
        <Animated.View key={digit + index} entering={ZoomIn.springify().damping(14).stiffness(260)}>
          <Text fontSize="7" fontWeight="600" fontVariant={['tabular-nums']}>{digit}</Text>
        </Animated.View>
      ) : (
        <Animated.View style={[{ width: 2, height: 24, borderRadius: 1, backgroundColor: theme['accent-9'] }, caret]} />
      )}
    </Animated.View>
  );
}
