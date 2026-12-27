/**
 * @title Badge
 * @category Basics
 * @description A small label for a status or a count. Counts roll to the new number and bump once.
 * @tags spring, variants
 * @keep the bump only firing when the count goes up
 */
import { useEffect, useRef, type ReactNode } from 'react';
import Animated, { FadeInDown, FadeInUp, FadeOutDown, FadeOutUp, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { spring, styled, Text, Theme, View } from '../design';

const Frame = styled(View, {
  flexDirection: 'row',
  items: 'center',
  justify: 'center',
  gap: '1.5',
  self: 'flex-start',
  h: 24,
  minW: 24,
  px: '2',
  rounded: 'full',
  borderWidth: 1,
  overflow: 'hidden',
  variants: {
    look: {
      soft: { bg: 'color-3', borderColor: 'transparent' },
      solid: { bg: 'color-9', borderColor: 'transparent' },
      outline: { bg: 'transparent', borderColor: 'color-6' },
    },
  },
});

export interface BadgeProps {
  /** Label text. Leave it out when you pass `count`. */
  children?: ReactNode;
  /** A number that animates when it changes. */
  count?: number;
  /** Counts above this show as `99+`. @default 99 */
  max?: number;
  /** @default 'soft' */
  look?: 'soft' | 'solid' | 'outline';
  /** Color theme, for example `green`. @default 'accent' */
  theme?: string;
  /** Shows a small dot before the label. @default false */
  dot?: boolean;
}

export function Badge({ children, count, max = 99, look = 'soft', theme = 'accent', dot = false }: BadgeProps) {
  const scale = useSharedValue(1);
  const before = useRef(count ?? 0);
  const up = (count ?? 0) >= before.current;
  useEffect(() => {
    if (count === undefined) return;
    if (count > before.current) scale.value = withSequence(withSpring(1.18, spring('quickest')), withSpring(1, spring('bouncy')));
    before.current = count;
  }, [count]);
  const bump = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ink = look === 'solid' ? 'on-color' : 'color-11';
  const label = count === undefined ? children : count > max ? `${max}+` : String(count);
  return (
    <Theme name={theme}>
      <Animated.View style={[{ alignSelf: 'flex-start' }, bump]}>
        <Frame look={look} accessibilityLabel={count === undefined ? undefined : String(count)}>
          {dot ? <View w={6} h={6} rounded="full" bg={look === 'solid' ? 'on-color' : 'color-9'} /> : null}
          {count === undefined ? (
            <Text fontSize="2" fontWeight="600" color={ink}>{label}</Text>
          ) : (
            <Animated.View key={String(label)} entering={(up ? FadeInDown : FadeInUp).duration(180)} exiting={(up ? FadeOutUp : FadeOutDown).duration(140)}>
              <Text fontSize="2" fontWeight="600" color={ink} fontVariant={['tabular-nums']}>{label}</Text>
            </Animated.View>
          )}
        </Frame>
      </Animated.View>
    </Theme>
  );
}
