/**
 * @title Paper Fold
 * @category Space
 * @description A letter folded in three. Drag up to fold it away, down to open it flat.
 * @tags 3d, gesture
 * @keep each panel hanging from the one above, with shade that grows with the fold
 */
import { StyleSheet } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { Heading, spring, Text, useTheme, View, YStack } from '../design';
import { Stage, useStage } from './kit';

const W = 280;
const PANEL = 132;
const DEPTH = 900;

export interface PaperFoldProps {
  /** Number of panels. @default 3 */
  panels?: number;
}

export function PaperFold({ panels = 3 }: PaperFoldProps) {
  const theme = useTheme();
  const [, onLayout] = useStage();
  const fold = useSharedValue(0.35);
  const start = useSharedValue(0);
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      start.value = fold.value;
    },
    onUpdate: (e) => {
      'worklet';
      fold.value = Math.min(1, Math.max(0, start.value - e.translationY / 320));
    },
    onDeactivate: (e) => {
      'worklet';
      fold.value = withSpring(fold.value - e.velocityY / 2400 > 0.5 ? 0.92 : 0, spring('bouncy'));
    },
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Letter. Drag up to fold, down to open." background={theme['color-3']} hint="Drag up and down">
      <View flex={1} items="center" justify="center">
        <View w={W} h={PANEL * panels}>
          {Array.from({ length: panels }, (_, i) => <Panel key={i} index={i} panels={panels} fold={fold} />)}
        </View>
      </View>
    </Stage>
  );
}

function Panel({ index, panels, fold }: { index: number; panels: number; fold: SharedValue<number> }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const a = (fold.value * Math.PI) / 2.06;
    // The edge that comes toward you looks taller than the one going away. Working
    // out both lets every panel start exactly where the last one ends.
    const half = PANEL / 2;
    const near = (half * Math.cos(a) * DEPTH) / (DEPTH - half * Math.sin(a));
    const far = (half * Math.cos(a) * DEPTH) / (DEPTH + half * Math.sin(a));
    const top = ((PANEL - near - far) * panels) / 2 + index * (near + far);
    const shift = top + (index % 2 === 0 ? near : far) - index * PANEL - half;
    return { transform: [{ translateY: shift }, { perspective: DEPTH }, { rotateX: `${(index % 2 === 0 ? -a : a) * (180 / Math.PI)}deg` }] };
  });
  const shade = useAnimatedStyle(() => ({ opacity: fold.value * (index % 2 === 0 ? 0.12 : 0.42) }));
  return (
    <Animated.View style={[{ position: 'absolute', top: index * PANEL, width: W, height: PANEL + 0.6, overflow: 'hidden', backgroundColor: theme['background-strong'] }, style]}>
      <YStack position="absolute" top={-index * PANEL} w={W} h={PANEL * panels} p="5" gap="3">
        <Heading level={2}>Dear you,</Heading>
        <Text lineHeight={25}>The boats came back before the rain did. We hung the nets in the hall and ate standing up, laughing at the noise on the roof.</Text>
        <Text lineHeight={25}>Your room still smells of cedar. The window sticks, as it always has. Come before the figs are gone, and bring the blue coat.</Text>
        <Text fontFamily="heading" fontSize="6" color="accent-11">Ines</Text>
      </YStack>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, shade]} />
    </Animated.View>
  );
}
