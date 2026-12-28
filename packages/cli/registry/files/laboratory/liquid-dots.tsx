/**
 * @title Liquid Dots
 * @category Interface
 * @description Page dots that stretch toward the next page, thin out in the middle and snap back round.
 * @tags pager, gesture, skia
 * @keep the front edge leaving before the back edge follows
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, useTheme } from '../design';
import { paintPicture, PictureFill, useStage } from './kit';
import { Scenery } from './scenery';

export interface LiquidDotsProps {
  /** @default 5 */
  pages?: number;
  onPage?: (page: number) => void;
}

export function LiquidDots({ pages = 5, onPage }: LiquidDotsProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const page = useSharedValue(0);
  const from = useSharedValue(0);
  const [now, setNow] = useState(0);
  const go = (p: number) => {
    setNow(p);
    onPage?.(p);
  };
  const move = (by: number) => {
    const p = Math.max(0, Math.min(pages - 1, now + by));
    page.value = withSpring(p, spring('medium'));
    go(p);
  };
  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    onActivate: () => {
      'worklet';
      from.value = page.value;
    },
    onUpdate: (e) => {
      'worklet';
      const raw = from.value - e.translationX / Math.max(1, size.width);
      // Past the ends it only gives a little.
      page.value = raw < 0 ? raw * 0.3 : raw > pages - 1 ? pages - 1 + (raw - pages + 1) * 0.3 : raw;
    },
    onDeactivate: (e) => {
      'worklet';
      const goal = Math.max(0, Math.min(pages - 1, Math.round(page.value - (e.velocityX / Math.max(1, size.width)) * 0.22)));
      page.value = withSpring(goal, spring('medium'));
      scheduleOnRN(go, goal);
    },
  });
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: -page.value * size.width }] }));
  const [on, off] = [Skia.Color('#ffffff'), Skia.Color('rgba(255,255,255,0.45)')];
  const [gap, r] = [30, 6];
  const wide = pages * gap + 26;
  const picture = useDerivedValue(() => {
    const p = page.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const at = (i: number) => {
        'worklet';
        return 13 + (i + 0.5) * gap;
      };
      paint.setColor(off);
      for (let i = 0; i < pages; i++) canvas.drawCircle(at(i), 23, r, paint);
      const base = Math.floor(p);
      const f = p - base;
      const [back, front] = [at(base + Math.max(0, f * 2 - 1)), at(base + Math.min(1, f * 2))];
      const pull = (front - back) / gap;
      const neck = r * (1.35 - pull * 0.95);
      paint.setColor(on);
      canvas.drawCircle(back, 23, r * (1.35 - Math.max(0, pull) * 0.3), paint);
      canvas.drawCircle(front, 23, r * (1.35 - Math.max(0, pull) * 0.3), paint);
      const path = Skia.PathBuilder.Make().moveTo(back, 23 - r * 1.05).quadTo((back + front) / 2, 23 - neck, front, 23 - r * 1.05).lineTo(front, 23 + r * 1.05).quadTo((back + front) / 2, 23 + neck, back, 23 + r * 1.05);
      canvas.drawPath(path.close().build(), paint);
    });
  });
  return (
    <GestureDetector gesture={pan}>
      <RNView accessible accessibilityRole="adjustable" accessibilityLabel="Pages" aria-valuetext={`Page ${now + 1} of ${pages}`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)} onLayout={onLayout} style={{ flex: 1, overflow: 'hidden', backgroundColor: theme.background }}>
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row' }, strip]}>
          {size.width > 0 ? Array.from({ length: pages }, (_, i) => <RNView key={i} style={{ width: size.width, height: size.height }}><Scenery index={i} /></RNView>) : null}
        </Animated.View>
        <RNView pointerEvents="none" style={{ position: 'absolute', bottom: 56, left: size.width / 2 - wide / 2, width: wide, height: 46, borderRadius: 23, backgroundColor: 'rgba(20,16,24,0.42)' }}>
          <RNView style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView>
        </RNView>
      </RNView>
    </GestureDetector>
  );
}
