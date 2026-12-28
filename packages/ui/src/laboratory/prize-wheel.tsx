/**
 * @title Prize Wheel
 * @category Physics
 * @description Flick it round. It clicks past every peg, slows down and settles on something.
 * @tags gesture, physics, svg
 * @keep turning by angle round the hub, so it follows the finger from any side
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDecay } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon, type IconName } from '../components/icon';
import { Heading, readableOn, Text, useSeriesColors, useTheme, YStack } from '../design';

export interface Prize {
  icon: IconName;
  label: string;
}

const PRIZES: Prize[] = [
  { icon: 'sun', label: 'A day off' },
  { icon: 'bag', label: 'Free shipping' },
  { icon: 'heart', label: 'A kind word' },
  { icon: 'star', label: 'Double points' },
  { icon: 'camera', label: 'A new photo' },
  { icon: 'moon', label: 'An early night' },
  { icon: 'bolt', label: 'A head start' },
  { icon: 'mail', label: 'A postcard' },
];

export interface PrizeWheelProps {
  prizes?: Prize[];
  /** @default 320 */
  size?: number;
  onPrize?: (prize: Prize) => void;
}

export function PrizeWheel({ prizes = PRIZES, size = 320, onPrize }: PrizeWheelProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [won, setWon] = useState<number | null>(null);
  const turn = useSharedValue(0);
  const last = useSharedValue(0);
  const speed = useSharedValue(0);
  const r = size / 2;
  const slice = 360 / prizes.length;
  const finish = (i: number) => {
    setWon(i);
    onPrize?.(prizes[i]);
  };
  const angle = (x: number, y: number) => {
    'worklet';
    return (Math.atan2(y - r, x - r) * 180) / Math.PI;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      // Setting it to itself stops a spin that is still going.
      turn.value = turn.value + 0;
      last.value = angle(e.x, e.y);
      speed.value = 0;
      scheduleOnRN(setWon, null);
    },
    onUpdate: (e) => {
      'worklet';
      const now = angle(e.x, e.y);
      const d = ((now - last.value + 540) % 360) - 180;
      last.value = now;
      turn.value += d;
      // Speed round the hub, in degrees per second.
      const [dx, dy] = [e.x - r, e.y - r];
      speed.value = (((dx * e.velocityY - dy * e.velocityX) / Math.max(900, dx * dx + dy * dy)) * 180) / Math.PI;
    },
    onFinalize: () => {
      'worklet';
      const v = Math.max(-1800, Math.min(1800, speed.value));
      if (Math.abs(v) < 40) return;
      turn.value = withDecay({ velocity: v, deceleration: 0.9985 }, (done) => {
        'worklet';
        if (done) scheduleOnRN(finish, Math.floor(((((-turn.value % 360) + 360) % 360) / slice + 0.5) % prizes.length));
      });
    },
  });
  const wheel = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  // Each peg lifts the pointer, which falls back once it has passed.
  const pointer = useAnimatedStyle(() => {
    const p = (((turn.value + slice / 2) % slice) + slice) % slice / slice;
    return { transform: [{ rotate: `${p < 0.22 ? -(1 - p / 0.22) * 24 : 0}deg` }] };
  });
  const edge = (deg: number, k = 1) => [r + Math.cos(((deg - 90) * Math.PI) / 180) * r * k, r + Math.sin(((deg - 90) * Math.PI) / 180) * r * k];
  return (
    <YStack flex={1} items="center" justify="center" gap="7" bg="background">
      <YStack items="center" gap="1" h={64}>
        <Heading fontSize="8">{won === null ? 'Give it a flick' : prizes[won].label}</Heading>
        <Text color="muted">{won === null ? 'It stops where it likes' : 'That one is yours'}</Text>
      </YStack>
      <RNView style={{ alignItems: 'center' }}>
        <GestureDetector gesture={pan}>
          <RNView accessible accessibilityLabel={won === null ? 'Prize wheel. Flick to spin.' : `Prize wheel. ${prizes[won].label}.`} style={{ width: size, height: size }}>
            <Animated.View style={[{ width: size, height: size }, wheel]}>
              <Svg width={size} height={size}>
                {prizes.map((p, i) => {
                  const [x1, y1] = edge((i - 0.5) * slice);
                  const [x2, y2] = edge((i + 0.5) * slice);
                  return <Path key={p.label} d={`M${r} ${r}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`} fill={series[i % series.length]} stroke={theme.background} strokeWidth={3} />;
                })}
                {prizes.map((p, i) => {
                  const [x, y] = edge((i - 0.5) * slice, 0.94);
                  return <Circle key={p.label} cx={x} cy={y} r={4} fill={theme.background} />;
                })}
                <Circle cx={r} cy={r} r={26} fill={theme.background} />
                <Circle cx={r} cy={r} r={9} fill={theme.color} />
              </Svg>
              {prizes.map((p, i) => {
                const [x, y] = edge(i * slice, 0.66);
                return (
                  <RNView key={p.label} style={{ position: 'absolute', left: x - 17, top: y - 17, transform: [{ rotate: `${i * slice}deg` }] }}>
                    <Icon name={p.icon} size={34} color={readableOn(series[i % series.length])} />
                  </RNView>
                );
              })}
            </Animated.View>
          </RNView>
        </GestureDetector>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -24, width: 30, height: 46, transformOrigin: '50% 20%' }, pointer]}>
          <Svg width={30} height={46} viewBox="0 -4 30 46"><Path d="M15 41 3 16a13 13 0 1 1 24 0Z" fill={theme.color} stroke={theme.background} strokeWidth={3} strokeLinejoin="round" /></Svg>
        </Animated.View>
      </RNView>
    </YStack>
  );
}
