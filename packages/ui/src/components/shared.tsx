/** Small pieces that several components share. */
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { createAnimatedComponent, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { resolveFace, spring, useConfig } from '../design';

const AnimatedPressable = createAnimatedComponent(Pressable);

export interface PressScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Scale while pressed. @default 0.96 */
  to?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** A pressable that gives a little under the finger and springs back. */
export function PressScale({ to = 0.96, style, children, onPressIn, onPressOut, ...props }: PressScaleProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(e) => {
        if (!reduced) scale.value = withSpring(to, spring('quickest'));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, spring('bouncy'));
        onPressOut?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}


/** Font styles for a `TextInput`, which cannot use the themed `Text`. */
export function useFieldFont(weight: '400' | '500' | '600' = '400') {
  const { fonts } = useConfig();
  // The browser's own focus box would be drawn inside ours.
  return { ...resolveFace(fonts.body, weight), outlineStyle: 'solid', outlineWidth: 0 } as const;
}
