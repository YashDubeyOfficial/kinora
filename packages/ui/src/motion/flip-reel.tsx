/**
 * @title Flip Reel
 * @category Carousels
 * @description The hand-cranked viewer this library is named after. Each page folds down over the next one, so dragging plays a film.
 * @tags gesture, 3d, loop
 * @keep the fold across the middle, which holds every page inside the frame, and the short rest between pages
 */
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

export interface FlipReelProps {
  /** Number of pages in the film. 12 to 24 looks right. */
  frames: number;
  /** Draws one page. */
  renderFrame: (index: number) => ReactNode;
  /** @default 220 */
  width?: number;
  /** @default 160 */
  height?: number;
  /** Turns by itself until someone touches it. @default true */
  autoPlay?: boolean;
  /** Pages per second while it plays. @default 6 */
  speed?: number;
  /** Points of drag per page. @default 16 */
  distance?: number;
}

const RADIUS = 14;
/** Part of each page's turn that it spends lying still. */
const REST = 0.3;

export function FlipReel({ frames, renderFrame, width = 220, height = 160, autoPlay = true, speed = 6, distance = 16 }: FlipReelProps) {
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
      <Animated.View accessible accessibilityRole="image" accessibilityLabel="Flip book. Drag to play." style={{ width, height: height + 10 }}>
        {[10, 5].map((drop) => (
          <View key={drop} style={{ position: 'absolute', left: drop, right: drop, bottom: 10 - drop, height: 40, borderRadius: RADIUS, backgroundColor: drop === 10 ? '#b9ae9b' : '#d8ccb6' }} />
        ))}
        {Array.from({ length: frames }, (_, i) => (
          <Page key={i} index={i} count={frames} position={position} width={width} height={height}>
            {renderFrame(i)}
          </Page>
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', zIndex: 5, top: height / 2 - 0.5, width, height: 1, backgroundColor: 'rgba(0, 0, 0, 0.16)' }} />
      </Animated.View>
    </GestureDetector>
  );
}

interface PageProps {
  index: number;
  count: number;
  position: SharedValue<number>;
  width: number;
  height: number;
  children: ReactNode;
}

function Page(props: PageProps) {
  return (
    <>
      <Half {...props} upper />
      <Half {...props} upper={false} />
    </>
  );
}

/** How far the page in front has fallen, and which part this page plays in it. */
function turn(position: number, index: number, count: number) {
  'worklet';
  const page = Math.floor(position);
  const t = Math.max(0, (position - page - REST) / (1 - REST));
  const now = ((page % count) + count) % count;
  return { fall: t * t * (3 - 2 * t), front: index === now, next: index === (now + 1) % count };
}

/** Half a page. The upper half falls to the fold, and the next page's lower half carries on from there. */
function Half({ index, count, position, width, height, upper, children }: PageProps & { upper: boolean }) {
  const style = useAnimatedStyle(() => {
    const { fall, front, next } = turn(position.value, index, count);
    const moving = upper ? front : next;
    const shown = moving ? (upper ? fall < 0.5 : fall >= 0.5) : front || next;
    const angle = !moving || !shown ? 0 : upper ? -fall * 180 : (1 - fall) * 180;
    return { opacity: shown ? 1 : 0, zIndex: moving ? 3 : 1, transform: [{ perspective: height * 8 }, { rotateX: `${angle}deg` }] };
  });
  const shade = useAnimatedStyle(() => {
    const { fall, front, next } = turn(position.value, index, count);
    const moving = upper ? front : next;
    return { opacity: moving ? (upper ? fall : 1 - fall) * 0.5 : upper ? (1 - fall) * 0.25 : fall * 0.25 };
  });
  const round = upper ? { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS } : { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS };
  return (
    <Animated.View style={[{ position: 'absolute', top: upper ? 0 : height / 2, width, height: height / 2, overflow: 'hidden', transformOrigin: upper ? 'center bottom' : 'center top' }, round, style]}>
      <View style={{ position: 'absolute', top: upper ? 0 : -height / 2, width, height }}>{children}</View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: '#14110f' }, shade]} />
    </Animated.View>
  );
}
