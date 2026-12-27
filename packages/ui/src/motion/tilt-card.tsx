/**
 * @title Tilt Card
 * @category Cards
 * @description The card leans toward your finger and a highlight slides across it. Layers inside float at their own depth.
 * @tags gesture, 3d, depth
 * @keep the highlight moving against the tilt, and the wobble when you let go
 */
import { createContext, use, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { spring, useConfig } from '../design';

const TiltContext = createContext<{ x: SharedValue<number>; y: SharedValue<number> } | null>(null);

export interface TiltCardProps {
  children: ReactNode;
  /** @default 280 */
  width?: number;
  /** @default 360 */
  height?: number;
  /** Greatest lean in degrees. @default 16 */
  max?: number;
  /** Strength of the highlight, 0 to 1. @default 0.4 */
  glare?: number;
}

export function TiltCard({ children, width = 280, height = 360, max = 16, glare = 0.4 }: TiltCardProps) {
  const { tokens } = useConfig();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const move = (px: number, py: number) => {
    'worklet';
    x.value = withSpring(Math.max(-1, Math.min(1, (px / width) * 2 - 1)), spring('quicker'));
    y.value = withSpring(Math.max(-1, Math.min(1, (py / height) * 2 - 1)), spring('quicker'));
  };
  const rest = () => {
    'worklet';
    x.value = withSpring(0, spring('superBouncy'));
    y.value = withSpring(0, spring('superBouncy'));
    held.value = withSpring(0, spring('medium'));
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      held.value = withSpring(1, spring('quick'));
      move(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onFinalize: rest,
  });
  const hover = useHoverGesture({
    onBegin: () => {
      'worklet';
      held.value = withSpring(1, spring('quick'));
    },
    onUpdate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onFinalize: rest,
  });
  const gesture = useSimultaneousGestures(pan, hover);
  const card = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateX: `${-y.value * max}deg` }, { rotateY: `${x.value * max}deg` }, { scale: 1 + held.value * 0.03 }] }));
  const light = useAnimatedStyle(() => ({ opacity: 0.35 + held.value * 0.65, transform: [{ translateX: -x.value * width * 0.45 }, { translateY: -y.value * height * 0.45 }] }));
  return (
    <TiltContext value={{ x, y }}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ width, height }, card]}>
          {children}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: tokens.radius['7'], overflow: 'hidden' }]}>
            <Animated.View style={[{ position: 'absolute', left: -width / 2, top: -height / 2, width: width * 2, height: height * 2 }, light]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <RadialGradient id="kinora-glare" cx="50%" cy="50%" r="38%">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity={glare} />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#kinora-glare)" />
              </Svg>
            </Animated.View>
          </View>
        </Animated.View>
      </GestureDetector>
    </TiltContext>
  );
}

/** Put content in here to lift it off the card. Higher depth moves further. */
export function TiltLayer({ depth = 1, children }: { depth?: number; children: ReactNode }) {
  const tilt = use(TiltContext);
  if (!tilt) throw new Error('TiltLayer needs a TiltCard above it');
  const { x, y } = tilt;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 12 * depth }, { translateY: y.value * 12 * depth }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
