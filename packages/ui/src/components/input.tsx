/**
 * @title Input
 * @category Inputs
 * @description The label lifts out of the way when you focus. An error shakes once and says what to fix.
 * @tags spring, form
 * @keep the label staying readable above the text, so nobody loses track of the field
 */
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View as RNView, type TextInputProps } from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { spring, Text, useConfig, useTheme } from '../design';
import { Icon, type IconName } from './icon';
import { useFieldFont } from './shared';

export interface InputProps extends Pick<TextInputProps, 'keyboardType' | 'autoCapitalize' | 'autoComplete' | 'returnKeyType' | 'onSubmitEditing' | 'onBlur'> {
  /** Name of the field. It sits inside until you type. */
  label: string;
  value: string;
  onChangeText?: (text: string) => void;
  /** Hint below the field. */
  help?: string;
  /** What is wrong and how to fix it. Replaces the hint. */
  error?: string;
  /** Icon at the start of the field. */
  icon?: IconName;
  /** Hides the text and adds a button to show it. @default false */
  secure?: boolean;
  /** @default false */
  disabled?: boolean;
}

export function Input({ label, value, onChangeText, help, error, icon, secure = false, disabled = false, onBlur, ...rest }: InputProps) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const font = useFieldFont();
  const [focus, setFocus] = useState(false);
  const [shown, setShown] = useState(false);
  const up = focus || value.length > 0;
  const lift = useDerivedValue(() => withSpring(up ? 1 : 0, spring('quick')));
  const shake = useSharedValue(0);
  useEffect(() => {
    if (error) shake.value = withSequence(withTiming(-7, { duration: 50 }), withTiming(6, { duration: 70 }), withTiming(-4, { duration: 70 }), withSpring(0, spring('bouncy')));
  }, [error]);
  const labelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -11 * lift.value }, { scale: 1 - 0.22 * lift.value }] }));
  const field = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const edge = error ? theme.critical : focus ? theme['accent-9'] : theme['border-color-hover'];
  return (
    <RNView style={{ width: '100%', gap: 6, opacity: disabled ? 0.5 : 1 }}>
      <Animated.View style={[{ height: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: tokens.radius['4'], borderWidth: 1.5, borderColor: edge, backgroundColor: theme['background-strong'] }, field]}>
        {icon ? <Icon name={icon} size={18} color={focus ? 'accent-9' : 'muted'} /> : null}
        <RNView style={{ flex: 1, height: '100%', justifyContent: 'center' }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, transformOrigin: 'left center' }, labelStyle]}>
            <Text fontSize="4" color={error ? 'critical' : 'muted'}>{label}</Text>
          </Animated.View>
          <TextInput
            {...rest}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocus(true)}
            onBlur={(e) => {
              setFocus(false);
              onBlur?.(e);
            }}
            editable={!disabled}
            secureTextEntry={secure && !shown}
            accessibilityLabel={label}
            accessibilityHint={error ?? help}
            selectionColor={theme['accent-9']}
            style={[{ height: '100%', paddingTop: 16, paddingBottom: 0, fontSize: 15, color: theme.color, outlineWidth: 0 }, font]}
          />
        </RNView>
        {secure ? (
          <Pressable onPress={() => setShown((s) => !s)} hitSlop={10} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'}>
            <Icon name="eye" size={18} color={shown ? 'accent-9' : 'muted'} />
          </Pressable>
        ) : null}
      </Animated.View>
      {error || help ? (
        <Animated.View key={error ?? 'help'} entering={FadeInDown.duration(180)} exiting={FadeOut.duration(100)}>
          <Text fontSize="2" color={error ? 'critical' : 'muted'} px="3.5">{error ?? help}</Text>
        </Animated.View>
      ) : null}
    </RNView>
  );
}
