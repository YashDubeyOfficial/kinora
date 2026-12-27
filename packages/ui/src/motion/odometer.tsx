/**
 * @title Odometer
 * @category Type
 * @description Digits on wheels. Each one rolls the short way to its new value, the ones on the right first.
 * @tags spring, type
 * @keep digits keyed from the right, so 99 to 100 adds a wheel on the left
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { spring, Text, type ThemeKey } from '../design';

export interface OdometerProps {
  value: number;
  /** Turns the number into text. Digits roll, everything else stays still. */
  format?: (value: number) => string;
  /** Text size in points. @default 56 */
  size?: number;
  /** @default 'heading' */
  font?: 'heading' | 'body' | 'mono';
  /** Theme key or any color. @default 'color' */
  color?: ThemeKey | (string & {});
}

const slide = LinearTransition.springify().damping(20).stiffness(200);

export function Odometer({ value, format = (v) => v.toLocaleString('en-US'), size = 56, font = 'heading', color = 'color' }: OdometerProps) {
  const [width, setWidth] = useState(0);
  const text = format(value);
  const line = Math.round(size * 1.16);
  const chars = [...text];
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text} style={{ flexDirection: 'row', height: line, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', opacity: 0 }} onLayout={(e) => setWidth(Math.ceil(e.nativeEvent.layout.width / 10))}>
        <Text fontSize={size} lineHeight={line} fontFamily={font} fontWeight="700" fontVariant={['tabular-nums']} numberOfLines={1}>0000000000</Text>
      </View>
      {width > 0
        ? chars.map((c, i) => {
            const place = chars.length - i;
            return /\d/.test(c) ? (
              <Animated.View key={`d${place}`} layout={slide} entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
                <Wheel digit={Number(c)} delay={(place - 1) * 28} {...{ size, line, width, font, color }} />
              </Animated.View>
            ) : (
              <Animated.View key={`c${place}${c}`} layout={slide} entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
                <Text fontSize={size} lineHeight={line} fontFamily={font} fontWeight="700" color={color}>{c}</Text>
              </Animated.View>
            );
          })
        : null}
    </View>
  );
}

function Wheel({ digit, delay, size, line, width, font, color }: { digit: number; delay: number; size: number; line: number; width: number; font: 'heading' | 'body' | 'mono'; color: string }) {
  const at = useSharedValue(0);
  useEffect(() => {
    const now = ((at.value % 10) + 10) % 10;
    let by = digit - now;
    if (by > 5) by -= 10;
    if (by < -5) by += 10;
    at.value = withDelay(delay, withSpring(Math.round(at.value + by), spring({ duration: 620, bounce: 0.16 })));
  }, [digit]);
  return (
    <View style={{ width, height: line }}>
      {Array.from({ length: 10 }, (_, n) => (
        <Digit key={n} n={n} at={at} {...{ size, line, width, font, color }} />
      ))}
    </View>
  );
}

function Digit({ n, at, size, line, width, font, color }: { n: number; at: SharedValue<number>; size: number; line: number; width: number; font: 'heading' | 'body' | 'mono'; color: string }) {
  const style = useAnimatedStyle(() => {
    let off = (((n - at.value) % 10) + 10) % 10;
    if (off > 5) off -= 10;
    return { opacity: Math.abs(off) > 1 ? 0 : 1 - Math.abs(off) * 0.6, transform: [{ translateY: off * line }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width, alignItems: 'center' }, style]}>
      <Text fontSize={size} lineHeight={line} fontFamily={font} fontWeight="700" fontVariant={['tabular-nums']} color={color}>{n}</Text>
    </Animated.View>
  );
}
