/**
 * @title Wipe Pages
 * @category Onboarding
 * @description The next page waits behind a curved edge. Pull it across, or tap, and it washes over this one.
 * @tags svg, gesture, welcome
 * @keep the edge bulging toward your finger
 */
import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { createAnimatedComponent, useAnimatedProps, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { Icon, type IconName } from '../components/icon';
import { Heading, mix, Paragraph, readableOn, spring, useSeriesColors, useTheme, YStack } from '../design';

const AnimatedPath = createAnimatedComponent(Path);

export interface WipePagesProps {
  /** @default three pages */
  pages?: { icon: IconName; title: string; text: string }[];
  /** Width of the edge that shows at rest. @default 26 */
  edge?: number;
  onPage?: (index: number) => void;
}

const PAGES: { icon: IconName; title: string; text: string }[] = [{ icon: 'sun', title: 'Start small', text: 'One good habit is worth ten big plans.' }, { icon: 'heart', title: 'Keep it kind', text: 'Miss a day and nothing breaks. Pick it up again.' }, { icon: 'star', title: 'See it add up', text: 'Look back in a month. You will be surprised.' }];

export function WipePages({ pages = PAGES, edge = 26, onPage }: WipePagesProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const id = useId();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [at, setAt] = useState(0);
  const { width: W, height: H } = size;
  const p = useSharedValue(0);
  const y = useSharedValue(400);
  const pull = useSharedValue(0);
  const colorOf = (i: number) => (i % pages.length === 0 ? theme['accent-9'] : mix(series[(i % pages.length) + 1], '#000000', 0.06));
  const landed = () => {
    const next = (at + 1) % pages.length;
    setAt(next);
    onPage?.(next);
    p.value = 0;
    pull.value = 0;
    pull.value = withSpring(edge / 60, spring('bouncy'));
  };
  const finish = () => {
    'worklet';
    pull.value = withSpring(0, spring('medium'));
    p.value = withSpring(1, { duration: 620, dampingRatio: 1 }, (done) => {
      'worklet';
      if (done) scheduleOnRN(landed);
    });
  };
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      y.value = e.y;
      const d = Math.max(0, -e.translationX);
      pull.value = Math.min(1.6, 0.3 + d / 110);
      p.value = Math.max(0, d / W - 0.12) * 0.7;
    },
    onDeactivate: (e) => {
      'worklet';
      if (-e.translationX > W * 0.28 || e.velocityX < -700) finish();
      else {
        p.value = withSpring(0, spring('medium'));
        pull.value = withSpring(0.3, spring('bouncy'));
      }
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || e.x < W * 0.6) return;
      y.value = e.y;
      finish();
    },
  });
  const wash = useAnimatedProps(() => {
    const x = W + 2 - (edge * 0.5 + p.value * (W + edge));
    const bump = (30 + pull.value * 90) * (1 - p.value);
    const [top, end] = [y.value - 170, y.value + 170];
    return { d: `M${W + 40} -200H${x}V${top}C${x} ${y.value - 80} ${x - bump} ${y.value - 70} ${x - bump} ${y.value}C${x - bump} ${y.value + 70} ${x} ${y.value + 80} ${x} ${end}V${H + 200}H${W + 40}Z` };
  });
  return (
    <GestureDetector gesture={useSimultaneousGestures(pan, tap)}>
      <View accessible accessibilityRole="button" accessibilityLabel={`${pages[at].title}. ${pages[at].text} Page ${at + 1} of ${pages.length}.`} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colorOf(at) }]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
        <Page key={at} page={pages[at]} color={colorOf(at)} />
        {W > 0 ? <Svg key={id} width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none"><AnimatedPath animatedProps={wash} fill={colorOf(at + 1)} /></Svg> : null}
      </View>
    </GestureDetector>
  );
}

function Page({ page, color }: { page: { icon: IconName; title: string; text: string }; color: string }): ReactNode {
  const ink = readableOn(color);
  return (
    <YStack flex={1} justify="center" gap="4" pl={36} pr={84}>
      <Animated.View><Icon name={page.icon} size={92} strokeWidth={1.4} color={ink} /></Animated.View>
      <Heading level={1} color={ink}>{page.title}</Heading>
      <Paragraph fontSize="6" color={ink}>{page.text}</Paragraph>
    </YStack>
  );
}
