/**
 * @title Flip Reel
 * @category Carousels
 * @description The hand-cranked viewer this library is named after. Frames stand on a spindle and flip past, so dragging plays a film.
 * @tags gesture, 3d, loop
 * @keep the pivot at the bottom edge, and the front frame falling faster than the back one rises
 */
import { useEffect, type ReactNode } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { offsetOf } from './core';

export interface FlipReelProps {
  /** Number of frames on the spindle. 12 to 24 looks right. */
  frames: number;
  /** Draws one frame. */
  renderFrame: (index: number) => ReactNode;
  /** @default 220 */
  width?: number;
  /** @default 160 */
  height?: number;
  /** Turns by itself until someone touches it. @default true */
  autoPlay?: boolean;
  /** Frames per second while it plays. @default 8 */
  speed?: number;
  /** Points of drag per frame. @default 16 */
  distance?: number;
}

export function FlipReel({ frames, renderFrame, width = 220, height = 160, autoPlay = true, speed = 8, distance = 16 }: FlipReelProps) {
  const reduced = useReducedMotion();
  const position = useSharedValue(0);
  const play = () => {
    'worklet';
    const from = position.value;
    position.value = withRepeat(withTiming(from + frames, { duration: (frames / speed) * 1000, easing: Easing.linear }), -1);
  };
  useEffect(() => {
    if (!autoPlay || reduced) return;
    play();
    return () => cancelAnimation(position);
  }, [autoPlay, reduced, speed, frames]);
  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      cancelAnimation(position);
    },
    onUpdate: (e) => {
      'worklet';
      position.value -= (e.changeX + e.changeY * 0.6) / distance;
    },
    onDeactivate: (e) => {
      'worklet';
      position.value = withDecay({ velocity: -(e.velocityX + e.velocityY * 0.6) / distance, deceleration: 0.997 }, (done) => {
        'worklet';
        if (done && autoPlay && !reduced) play();
      });
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessible accessibilityRole="image" accessibilityLabel="Flip book. Drag to play." style={{ width: width + 40, height: height * 2.2, alignItems: 'center' }}>
        {Array.from({ length: frames }, (_, i) => (
          <Frame key={i} index={i} count={frames} position={position} width={width} height={height}>
            {renderFrame(i)}
          </Frame>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

function Frame({ index, count, position, width, height, children }: { index: number; count: number; position: SharedValue<number>; width: number; height: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const offset = offsetOf(index, position.value, count, true);
    // Waiting frames fan out behind. The one in front drops through 0 to -1.
    const fall = offset < 0 ? Math.min(1, -offset) : 0;
    const wait = Math.max(0, offset);
    return {
      opacity: offset < -1 || wait > 7 ? 0 : offset < 0 ? Math.min(1, (1 - fall) * 3) : Math.min(1, 7.5 - wait),
      zIndex: 200 - Math.round(offset * 10),
      transform: [{ perspective: 900 }, { translateY: -wait * 8 }, { scale: 1 - wait * 0.022 }, { rotateX: `${-(fall * fall) * 168 + Math.min(10, wait * 2.2)}deg` }],
    };
  });
  const shade = useAnimatedStyle(() => {
    const offset = offsetOf(index, position.value, count, true);
    return { opacity: offset < 0 ? Math.min(0.55, -offset * 0.6) : Math.min(0.32, offset * 0.075) };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: height * 0.3, width, height, transformOrigin: 'center bottom', borderRadius: 10, overflow: 'hidden' }, style]}>
      {children}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: '#14110f' }, shade]} />
    </Animated.View>
  );
}
