/**
 * @title Card Deck
 * @category Cards
 * @description A pile you deal from. Throw the top card either way and it slides back in underneath.
 * @tags gesture, spring, stack
 * @keep the tilt growing from where the finger grabbed the card, and the pile stepping up as the top card leaves
 */
import { useState, type ReactNode } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ease, spring } from '../design';

export interface CardDeckProps<T> {
  data: readonly T[];
  renderItem: (item: T, index: number) => ReactNode;
  /** Called with the thrown item and the side it went to. */
  onThrow?: (item: T, side: 'left' | 'right') => void;
  /** @default 270 */
  itemWidth?: number;
  /** @default 360 */
  itemHeight?: number;
  /** How many cards show at once. @default 4 */
  visible?: number;
}

export function CardDeck<T>({ data, renderItem, onThrow, itemWidth = 270, itemHeight = 360, visible = 4 }: CardDeckProps<T>) {
  const [order, setOrder] = useState(() => data.map((_, i) => i));
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grip = useSharedValue(1);
  const lift = useSharedValue(0);
  const limit = itemWidth * 0.42;

  const rotate = (side: 'left' | 'right') => {
    onThrow?.(data[order[0]], side);
    setOrder((o) => [...o.slice(1), o[0]]);
    x.value = 0;
    y.value = 0;
    lift.value = 0;
  };
  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      grip.value = e.y > itemHeight / 2 ? -1 : 1;
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
      y.value = e.translationY;
      lift.value = Math.min(1, Math.abs(e.translationX) / limit);
    },
    onDeactivate: (e) => {
      'worklet';
      const aim = x.value + e.velocityX * 0.12;
      if (Math.abs(aim) < limit) {
        x.value = withSpring(0, spring('bouncy'));
        y.value = withSpring(0, spring('bouncy'));
        lift.value = withSpring(0, spring('medium'));
        return;
      }
      const side = aim > 0 ? 1 : -1;
      lift.value = withTiming(1, { duration: 180 });
      y.value = withTiming(y.value + e.velocityY * 0.08, { duration: 260 });
      x.value = withTiming(side * (itemWidth + 180), { duration: 260, easing: ease.out }, (done) => {
        'worklet';
        if (done) scheduleOnRN(rotate, side > 0 ? 'right' : 'left');
      });
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessible accessibilityRole="adjustable" accessibilityLabel="Card deck" accessibilityActions={[{ name: 'increment' }]} onAccessibilityAction={() => rotate('right')} style={{ width: itemWidth, height: itemHeight + (visible - 1) * 14, alignSelf: 'center' }}>
        {order.map((item, depth) =>
          depth > visible ? null : (
            <Card key={item} {...{ depth, visible, x, y, grip, lift }} width={itemWidth} height={itemHeight}>
              {renderItem(data[item], item)}
            </Card>
          ),
        )}
      </Animated.View>
    </GestureDetector>
  );
}

interface CardProps {
  depth: number;
  visible: number;
  x: SharedValue<number>;
  y: SharedValue<number>;
  grip: SharedValue<number>;
  lift: SharedValue<number>;
  width: number;
  height: number;
  children: ReactNode;
}

function Card({ depth, visible, x, y, grip, lift, width, height, children }: CardProps) {
  const top = depth === 0;
  const seen = useDerivedValue<number>(() => withTiming(depth < visible ? 1 : 0, { duration: 260 }));
  const style = useAnimatedStyle(() => {
    if (top) return { opacity: 1, transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${interpolate(x.value, [-width, width], [-16, 16]) * grip.value}deg` }, { scale: 1 }] };
    const d = depth - lift.value;
    return { opacity: depth === visible ? lift.value : seen.value, transform: [{ translateX: 0 }, { translateY: d * 14 + (height * d * 0.05) / 2 }, { rotate: '0deg' }, { scale: 1 - d * 0.05 }] };
  });
  return <Animated.View style={[{ position: 'absolute', width, height, zIndex: 100 - depth }, style]}>{children}</Animated.View>;
}
