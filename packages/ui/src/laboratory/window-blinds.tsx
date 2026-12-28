/**
 * @title Window Blinds
 * @category Controls
 * @description Drag to tip the slats and let the morning in, a stripe at a time.
 * @tags 3d, gesture, light
 * @keep each slat following the one above it by a moment
 */
import { StyleSheet, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, spring, Text, useTheme, View } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

export interface WindowBlindsProps {
  /** @default 13 */
  slats?: number;
  /** How far open it starts, 0 to 1. @default 0.45 */
  open?: number;
}

export function WindowBlinds({ slats = 13, open = 0.45 }: WindowBlindsProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const tip = useSharedValue(open);
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      tip.value = Math.max(0, Math.min(1, tip.value + e.changeY / 260));
    },
  });
  const [w, h] = [Math.min(size.width - 48, 380), size.height * 0.68];
  const dusk = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - tip.value) }));
  return (
    <GestureDetector gesture={pan}>
      <RNView accessible accessibilityRole="adjustable" accessibilityLabel="Blinds" accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => { tip.value = withSpring(Math.max(0, Math.min(1, tip.value + (e.nativeEvent.actionName === 'increment' ? 0.25 : -0.25))), spring('medium')); }} onLayout={onLayout} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(theme['accent-9'], '#f3e4cf', 0.72) }}>
        {size.width > 0 ? (
          <>
            <View w={w + 20} h={h + 20} p={10} rounded="4" bg="#ffffff">
              <View flex={1} overflow="hidden" rounded="2">
                <Scenery index={3} />
                {Array.from({ length: slats }, (_, i) => <Slat key={i} index={i} h={h / slats} tip={tip} />)}
                <View position="absolute" top={0} bottom={0} left="22%" w={2} bg="rgba(120,100,90,0.45)" />
                <View position="absolute" top={0} bottom={0} right="22%" w={2} bg="rgba(120,100,90,0.45)" />
              </View>
            </View>
            <View w={w + 56} h={16} rounded="full" mt={-4} bg="#ffffff" />
          </>
        ) : null}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#1a1330' }, dusk]} />
        <View pointerEvents="none" position="absolute" left={0} right={0} bottom={30} items="center"><Text fontSize="3" color="#ffffff">Drag down to open</Text></View>
      </RNView>
    </GestureDetector>
  );
}

function Slat({ index, h, tip }: { index: number; h: number; tip: SharedValue<number> }) {
  const k = useDerivedValue(() => withDelay(index * 14, withSpring(tip.value, spring('snappy'))));
  const style = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateX: `${4 + k.value * 82}deg` }] }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(0.5, k.value * 0.5)) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: index * h - 1, height: h + 2, backgroundColor: '#f6ecdf', borderBottomWidth: 2, borderBottomColor: '#dccbb8' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#8a6a58' }, shade]} />
    </Animated.View>
  );
}
