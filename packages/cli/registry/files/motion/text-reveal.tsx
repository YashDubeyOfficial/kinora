/**
 * @title Text Reveal
 * @category Type
 * @description Words arrive one after another. Rise, blur, flip or fall into place.
 * @tags type, stagger
 * @keep the whole sentence as one label for screen readers
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, type ThemeKey } from '../design';

export interface TextRevealProps {
  children: string;
  /** How each part arrives. @default 'rise' */
  effect?: 'rise' | 'blur' | 'flip' | 'drop';
  /** Animates by word or by letter. @default 'word' */
  by?: 'word' | 'letter';
  /** Milliseconds between parts. @default 60 */
  stagger?: number;
  /** Milliseconds before the first part. @default 0 */
  delay?: number;
  /** Text size in points. @default 40 */
  size?: number;
  /** A theme key or any color. @default 'color' */
  color?: ThemeKey | (string & {});
  /** @default 'left' */
  align?: 'left' | 'center';
}

export function TextReveal({ children, effect = 'rise', by = 'word', stagger = 60, delay = 0, size = 40, color = 'color', align = 'left' }: TextRevealProps) {
  const words = children.split(/\s+/);
  let n = 0;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={children} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: size * 0.24, justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
      {words.map((word, w) => (
        <View key={`${word}${w}`} style={{ flexDirection: 'row', overflow: effect === 'rise' ? 'hidden' : 'visible' }}>
          {(by === 'word' ? [word] : [...word]).map((part, i) => (
            <Part key={i} wait={delay + n++ * stagger} {...{ effect, size, color }}>{part}</Part>
          ))}
        </View>
      ))}
    </View>
  );
}

function Part({ children, wait, effect, size, color }: { children: string; wait: number; effect: NonNullable<TextRevealProps['effect']>; size: number; color: string }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    p.value = reduced ? 1 : withDelay(wait, withSpring(1, spring(effect === 'drop' ? 'bouncy' : { duration: 760, bounce: 0.08 })));
  }, [effect, reduced]);
  const style = usePartStyle(p, effect, size);
  return (
    <Animated.View style={style}>
      <Text fontFamily="heading" fontWeight="700" fontSize={size} lineHeight={Math.round(size * 1.14)} color={color}>{children}</Text>
    </Animated.View>
  );
}

function usePartStyle(p: SharedValue<number>, effect: NonNullable<TextRevealProps['effect']>, size: number) {
  return useAnimatedStyle(() => {
    const t = p.value;
    const left = 1 - t;
    const seen = Math.min(1, Math.max(0, t * 1.6));
    if (effect === 'rise') return { opacity: 1, transform: [{ translateY: left * size * 1.2 }, { rotate: `${left * 6}deg` }] };
    if (effect === 'blur') return { opacity: seen, filter: [{ blur: Math.max(0, left * 14) }], transform: [{ translateY: left * 10 }, { scale: 1 + left * 0.08 }] };
    if (effect === 'flip') return { opacity: seen, transform: [{ perspective: 500 }, { rotateX: `${left * -95}deg` }, { translateY: left * size * 0.4 }] };
    return { opacity: seen, transform: [{ translateY: -left * size * 1.4 }, { rotate: `${left * -14}deg` }] };
  });
}
