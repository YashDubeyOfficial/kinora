/**
 * @title Dialog
 * @category Overlays
 * @description A question that needs an answer. It springs up from the middle while the screen behind dims.
 * @tags spring, overlay
 * @keep the buttons saying what they do, and the backdrop closing it
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View as RNView } from 'react-native';
import Animated, { FadeIn, FadeOut, Keyframe } from 'react-native-reanimated';
import { ease, Heading, Text, useConfig, useTheme } from '../design';

const rise = new Keyframe({ 0: { opacity: 0, transform: [{ scale: 0.86 }, { translateY: 26 }] }, 100: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }], easing: ease.out } }).duration(340);
const fall = new Keyframe({ 0: { opacity: 1, transform: [{ scale: 1 }] }, 100: { opacity: 0, transform: [{ scale: 0.94 }] } }).duration(140);

export interface DialogProps {
  open: boolean;
  /** Called when the backdrop is pressed. */
  onClose: () => void;
  title: string;
  description?: string;
  /** Buttons, or anything else that goes under the text. */
  children?: ReactNode;
}

/** Render it last inside the root view of a screen. */
export function Dialog({ open, onClose, title, description, children }: DialogProps) {
  const theme = useTheme();
  const { tokens } = useConfig();
  if (!open) return null;
  return (
    <RNView style={[StyleSheet.absoluteFill, { zIndex: 50, alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.46)' }]}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View entering={rise} exiting={fall} accessibilityViewIsModal role="dialog" aria-label={title} style={{ width: '100%', maxWidth: 380, gap: 8, padding: 22, borderRadius: tokens.radius['7'], backgroundColor: theme['background-strong'], boxShadow: '0 24px 60px -12px rgba(0, 0, 0, 0.4)' }}>
        <Heading level={3}>{title}</Heading>
        {description ? <Text color="muted">{description}</Text> : null}
        {children ? <RNView style={{ marginTop: 14 }}>{children}</RNView> : null}
      </Animated.View>
    </RNView>
  );
}
