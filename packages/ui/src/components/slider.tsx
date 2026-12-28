/**
 * @title Slider
 * @category Inputs
 * @description Drag anywhere on the track. The value floats up while you hold it, and the track stretches if you pull past the end.
 * @tags gesture, spring
 * @keep the rubber band past both ends, and the value bubble
 */
import { useEffect, useState } from 'react';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme } from '../design';

export interface SliderProps {
  value: number;
  onValueChange?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Track thickness. @default 8 */
  thickness?: number;
  /** Shows the value above the thumb while dragging. @default true */
  showBubble?: boolean;
  formatValue?: (value: number) => string;
  /** Spoken name for screen readers. */
  label?: string;
}

const THUMB = 22;

export function Slider({ value, onValueChange, min = 0, max = 100, step = 1, thickness = 8, showBubble = true, formatValue = String, label }: SliderProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const span = Math.max(1, width - THUMB);
  const target = ((value - min) / (max - min || 1)) * span;
  const x = useSharedValue(target);
  const start = useSharedValue(0);
  const held = useSharedValue(0);
  const pull = useSharedValue(0);

  useEffect(() => {
    if (held.value === 0) x.value = withSpring(target, spring('quick'));
  }, [target]);

  const places = (String(step).split('.')[1] ?? '').length;
  const emit = (px: number) => {
    const raw = min + (px / span) * (max - min);
    const next = +Math.min(max, Math.max(min, Math.round((raw - min) / step) * step + min)).toFixed(places);
    if (next !== value) onValueChange?.(next);
  };
  useAnimatedReaction(
    () => (held.value > 0 ? x.value : -1),
    (now, before) => {
      if (now >= 0 && now !== before) scheduleOnRN(emit, now);
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-3, 3],
    failOffsetY: [-14, 14],
    onActivate: (e) => {
      'worklet';
      held.value = withSpring(1, spring('snappy'));
      start.value = Math.min(span, Math.max(0, e.x - THUMB / 2));
    },
    onUpdate: (e) => {
      'worklet';
      const raw = e.x - THUMB / 2;
      x.value = Math.min(span, Math.max(0, raw));
      const over = raw < 0 ? raw : raw > span ? raw - span : 0;
      pull.value = Math.sign(over) * Math.min(14, Math.sqrt(Math.abs(over)) * 1.6);
    },
    onDeactivate: () => {
      'worklet';
      held.value = withSpring(0, spring('quick'));
      pull.value = withSpring(0, spring('bouncy'));
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      scheduleOnRN(emit, Math.min(span, Math.max(0, e.x - THUMB / 2)));
    },
  });

  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: pull.value / 2 }, { scaleX: 1 + Math.abs(pull.value) / Math.max(1, width) }, { scaleY: 1 - Math.abs(pull.value) / 60 }],
  }));
  const fill = useAnimatedStyle(() => ({ width: x.value + THUMB / 2 }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value + pull.value }, { scale: 1 + held.value * 0.18 }] }));
  const bubble = useAnimatedStyle(() => ({
    opacity: Math.min(1, held.value),
    transform: [{ translateX: x.value + pull.value + THUMB / 2 - 28 }, { translateY: -34 * held.value }, { scale: 0.6 + held.value * 0.4 }],
  }));
  return (
    <GestureDetector gesture={useSimultaneousGestures(pan, tap)}>
      <Animated.View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={formatValue(value)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onValueChange?.(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
        style={{ height: 32, justifyContent: 'center', width: '100%' }}
      >
        {showBubble ? (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, width: 56, alignItems: 'center' }, bubble]}>
            <Animated.View style={{ backgroundColor: theme.color, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text fontSize="2" fontWeight="600" color="background" fontVariant={['tabular-nums']}>{formatValue(value)}</Text>
            </Animated.View>
          </Animated.View>
        ) : null}
        <Animated.View style={[{ height: thickness, borderRadius: thickness / 2, backgroundColor: theme['color-4'], overflow: 'hidden' }, track]}>
          <Animated.View style={[{ height: '100%', backgroundColor: theme['accent-9'] }, fill]} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: '#ffffff', borderWidth: 1, borderColor: theme['border-color'], boxShadow: '0 2px 6px rgba(0, 0, 0, 0.18)' }, thumb]} />
      </Animated.View>
    </GestureDetector>
  );
}
