/**
 * @title Button
 * @category Basics
 * @description Gives a little when pressed and springs back. Four looks, three sizes, and a loading state that keeps its width.
 * @tags spring, variants
 * @keep the press scale, and the label staying in the layout while loading so the width never jumps
 */
import type { ReactNode } from 'react';
import { View as RNView } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { styled, Text, Theme, useTheme, View, type ThemeKey } from '../design';
import { Icon, type IconName } from './icon';
import { PressScale } from './shared';
import { Spinner } from './spinner';

const Frame = styled(View, {
  flexDirection: 'row',
  items: 'center',
  justify: 'center',
  gap: '2',
  borderWidth: 1,
  borderColor: 'transparent',
  variants: {
    size: {
      sm: { h: 34, px: '3', rounded: '3' },
      md: { h: 44, px: '4', rounded: '4' },
      lg: { h: 52, px: '5', rounded: '4' },
    },
    look: {
      solid: { bg: 'accent-9' },
      soft: { bg: 'color-3' },
      outline: { borderColor: 'border-color-hover', bg: 'transparent' },
      ghost: { bg: 'transparent' },
    },
    round: { true: { rounded: 'full' } },
    full: { true: { w: '100%' } },
  },
});

const INK: Record<NonNullable<ButtonProps['look']>, ThemeKey> = { solid: 'on-accent', soft: 'color', outline: 'color', ghost: 'color' };
const TEXT = { sm: '3', md: '4', lg: '5' } as const;

export interface ButtonProps {
  children: ReactNode;
  onPress?: () => void;
  /** @default 'solid' */
  look?: 'solid' | 'soft' | 'outline' | 'ghost';
  /** @default 'md' */
  size?: 'sm' | 'md' | 'lg';
  /** Color theme for this button, for example `red`. */
  theme?: string;
  /** Icon before the label. */
  icon?: IconName;
  /** Icon after the label. */
  iconAfter?: IconName;
  /** Swaps the label for a spinner. @default false */
  loading?: boolean;
  /** @default false */
  disabled?: boolean;
  /** Pill shape. @default false */
  round?: boolean;
  /** Fills the width of the parent. @default false */
  full?: boolean;
}

export function Button({ children, onPress, look = 'solid', size = 'md', theme, icon, iconAfter, loading = false, disabled = false, round = false, full = false }: ButtonProps) {
  return (
    <Theme name={theme}>
      <Body {...{ children, onPress, look, size, icon, iconAfter, loading, disabled, round, full }} themed={!!theme} />
    </Theme>
  );
}

function Body({ children, onPress, look = 'solid', size = 'md', icon, iconAfter, loading, disabled, round, full, themed }: Omit<ButtonProps, 'theme'> & { themed: boolean }) {
  const values = useTheme();
  const ink = themed && look === 'solid' ? 'on-color' : INK[look];
  const px = size === 'sm' ? 16 : 18;
  return (
    <PressScale onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityState={{ disabled, busy: loading }} style={full ? { width: '100%' } : { alignSelf: 'flex-start' }}>
      <Frame look={look} size={size} round={round} full={full} opacity={disabled ? 0.45 : 1} {...(themed && look === 'solid' ? { bg: 'color-9' } : null)}>
        <RNView style={{ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: loading ? 0 : 1 }}>
          {icon ? <Icon name={icon} size={px} color={values[ink]} /> : null}
          <Text fontSize={TEXT[size]} fontWeight="600" color={ink} numberOfLines={1}>
            {children}
          </Text>
          {iconAfter ? <Icon name={iconAfter} size={px} color={values[ink]} /> : null}
        </RNView>
        {loading ? (
          <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={{ position: 'absolute' }}>
            <Spinner size={px + 2} color={values[ink]} />
          </Animated.View>
        ) : null}
      </Frame>
    </PressScale>
  );
}
