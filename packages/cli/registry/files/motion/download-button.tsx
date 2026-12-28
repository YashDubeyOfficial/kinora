/**
 * @title Download Button
 * @category Buttons
 * @description The button narrows into a bar, fills up while it counts, then opens again with a tick.
 * @tags button, progress, state
 * @keep the bar and the number sharing one value
 */
import { useEffect, useState } from 'react';
import Animated, { FadeIn, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { ease, spring, Text, useTheme, XStack } from '../design';

export interface DownloadButtonProps {
  /** From 0 to 1. Leave it out to watch a pretend download. */
  progress?: number;
  /** @default 240 */
  width?: number;
  onStart?: () => void;
}

export function DownloadButton({ progress, width = 240, onStart }: DownloadButtonProps) {
  const theme = useTheme();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [percent, setPercent] = useState(0);
  const p = useSharedValue(0);
  const busy = state === 'busy';
  useEffect(() => {
    if (progress !== undefined && busy) p.value = withTiming(progress, { duration: 200 });
  }, [busy, p, progress]);
  useAnimatedReaction(() => Math.round(p.value * 100), (now, before) => {
    if (now === before) return;
    scheduleOnRN(setPercent, now);
    if (now === 100) scheduleOnRN(setState, 'done');
  });
  const press = () => {
    if (busy) return;
    p.value = 0;
    if (state === 'done') return setState('idle');
    setState('busy');
    onStart?.();
    if (progress === undefined) p.value = withTiming(1, { duration: 2600, easing: ease.inOut });
  };
  const shell = useAnimatedStyle(() => ({ height: withSpring(busy ? 30 : 60, spring('bouncy')), borderRadius: withSpring(busy ? 15 : 30, spring('bouncy')) }), [busy]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <PressScale onPress={press} accessibilityRole="button" accessibilityLabel={busy ? `${percent} percent` : state === 'done' ? 'Downloaded' : 'Download'} aria-busy={busy} style={{ height: 60, justifyContent: 'center' }}>
      <Animated.View style={[{ width, overflow: 'hidden', justifyContent: 'center', backgroundColor: busy ? theme['accent-4'] : theme['accent-9'] }, shell]}>
        {busy ? <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: theme['accent-9'] }, fill]} /> : null}
        <Animated.View key={state} entering={FadeIn.delay(90)} exiting={FadeOut.duration(80)}>
          <XStack gap="2" items="center" justify="center">
            {busy ? null : <Icon name={state === 'done' ? 'check' : 'arrow-down'} size={20} color={theme['on-accent']} />}
            <Text fontWeight="600" fontSize={busy ? '3' : '5'} fontVariant={['tabular-nums']} color={busy && percent < 55 ? 'accent-11' : 'on-accent'}>{busy ? `${percent}%` : state === 'done' ? 'Saved' : 'Download'}</Text>
          </XStack>
        </Animated.View>
      </Animated.View>
    </PressScale>
  );
}
