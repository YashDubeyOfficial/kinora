/**
 * @title Alert
 * @category Feedback
 * @description A message in the page with an icon and an optional action. Dismiss it and the space closes smoothly.
 * @tags layout, status
 * @keep the icon beside the color, so the meaning never depends on color alone
 */
import { useState, type ReactNode } from 'react';
import { Pressable, View as RNView } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { styled, Text, Theme, View } from '../design';
import { Icon, type IconName } from './icon';

const TONES = {
  info: { theme: 'blue', icon: 'info' },
  good: { theme: 'green', icon: 'check' },
  warning: { theme: 'amber', icon: 'alert' },
  critical: { theme: 'red', icon: 'alert' },
} satisfies Record<string, { theme: string; icon: IconName }>;

const Frame = styled(View, { flexDirection: 'row', gap: '3', p: '3.5', rounded: '4', bg: 'color-3', borderWidth: 1, borderColor: 'color-5' });

export interface AlertProps {
  title: string;
  /** More detail under the title. */
  children?: ReactNode;
  /** @default 'info' */
  tone?: keyof typeof TONES;
  /** Text of the action. */
  action?: string;
  onAction?: () => void;
  /** Adds a close button. @default false */
  dismissible?: boolean;
  onDismiss?: () => void;
}

export function Alert({ title, children, tone = 'info', action, onAction, dismissible = false, onDismiss }: AlertProps) {
  const [open, setOpen] = useState(true);
  const { theme, icon } = TONES[tone];
  if (!open) return null;
  return (
    <Theme name={theme}>
      <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} layout={LinearTransition.springify().damping(20)} accessibilityRole="alert">
        <Frame>
          <RNView style={{ paddingTop: 1 }}><Icon name={icon} size={18} color="color-11" /></RNView>
          <RNView style={{ flex: 1, gap: 2 }}>
            <Text fontSize="3" fontWeight="600" color="color-12">{title}</Text>
            {typeof children === 'string' ? <Text fontSize="3" color="color-11">{children}</Text> : children}
            {action ? (
              <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                <Text fontSize="3" fontWeight="600" color="color-12" textDecorationLine="underline">{action}</Text>
              </Pressable>
            ) : null}
          </RNView>
          {dismissible ? (
            <Pressable
              onPress={() => {
                setOpen(false);
                onDismiss?.();
              }}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
            >
              <Icon name="close" size={16} color="color-11" />
            </Pressable>
          ) : null}
        </Frame>
      </Animated.View>
    </Theme>
  );
}
