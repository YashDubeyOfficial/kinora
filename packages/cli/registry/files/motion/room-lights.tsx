/**
 * @title Room Lights
 * @category Interaction
 * @description A room you can light. Tap the lamp to switch it on, then drag up or down to dim it.
 * @tags svg, switch, dimmer
 * @keep the cone of light, the wall and the floor changing together
 */
import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { mix, spring, Text, useTheme } from '../design';

export interface RoomLightsProps {
  /** From 0 to 1. @default 0.7 */
  initial?: number;
  /** @default 'Reading corner' */
  name?: string;
  onValueChange?: (level: number) => void;
}

export function RoomLights({ initial = 0.7, name = 'Reading corner', onValueChange }: RoomLightsProps) {
  const theme = useTheme();
  const id = useId().replace(/:/g, '');
  const [{ width: W, height: H }, setSize] = useState({ width: 0, height: 0 });
  const [shown, setShown] = useState(Math.round(initial * 100));
  const level = useSharedValue(initial);
  const last = useSharedValue(initial);
  useAnimatedReaction(() => Math.round(Math.max(0, Math.min(1, level.value)) * 100), (now, before) => {
    if (now === before) return;
    scheduleOnRN(setShown, now);
    if (onValueChange) scheduleOnRN(onValueChange, now / 100);
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (level.value > 0.02) last.value = Math.max(0.2, level.value);
      level.value = withSpring(level.value > 0.02 ? 0 : last.value, spring('quick'));
    },
  });
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      level.value = Math.max(0, Math.min(1, level.value - e.changeY / 320));
    },
  });
  const lit = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, level.value)) }));
  const warm = '#ffd58a';
  const night = mix(theme['accent-9'], '#0a0b10', 0.86);
  const [cx, lampY, floor] = [W / 2, H * 0.26, H * 0.74];
  return (
    <GestureDetector gesture={useSimultaneousGestures(tap, pan)}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={`${name} lamp`} aria-valuenow={shown} onLayout={(e) => setSize(e.nativeEvent.layout)} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: night }]}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: floor, bottom: 0, backgroundColor: mix(night, '#000000', 0.35) }} />
        <Animated.View style={[StyleSheet.absoluteFill, lit]}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: floor, backgroundColor: mix(theme['accent-9'], night, 0.55) }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: floor, bottom: 0, backgroundColor: mix(theme['accent-9'], night, 0.72) }} />
          {W > 0 ? <Svg width={W} height={H} style={StyleSheet.absoluteFill}><Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={warm} stopOpacity={0.9} /><Stop offset="1" stopColor={warm} stopOpacity={0.12} /></LinearGradient></Defs><Path d={`M${cx - 44} ${lampY}L${cx - W * 0.46} ${floor + 46}Q${cx} ${floor + 92} ${cx + W * 0.46} ${floor + 46}L${cx + 44} ${lampY}Z`} fill={`url(#${id})`} /></Svg> : null}
        </Animated.View>
        <View style={{ position: 'absolute', left: cx - 1.5, top: 0, width: 3, height: lampY - 50, backgroundColor: '#00000088' }} />
        {W > 0 ? <Svg width={W} height={H} style={StyleSheet.absoluteFill}><Path d={`M${cx - 20} ${lampY - 52}h40l28 52h-96Z`} fill={theme['accent-9']} strokeLinejoin="round" stroke={theme['accent-9']} strokeWidth={8} /><Path d={`M${cx - 78} ${floor + 26}v-74a16 16 0 0 1 16-16h20a16 16 0 0 1 16 16v26h66a14 14 0 0 1 14 14v34Z`} fill={mix(theme['accent-9'], '#000000', 0.5)} /></Svg> : null}
        <View style={{ position: 'absolute', left: 26, bottom: 54 }}><Text color="#ffffff" style={{ opacity: 0.75 }}>{name}</Text><Text fontFamily="heading" fontWeight="700" fontSize="10" color="#ffffff" fontVariant={['tabular-nums']}>{shown ? `${shown}%` : 'Off'}</Text></View>
      </View>
    </GestureDetector>
  );
}
