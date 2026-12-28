/**
 * @title Chase Loader
 * @category Loaders
 * @description A small blob runs from a bigger one round a ring, and always gets away.
 * @tags loop, loading, face
 * @keep the gap closing and opening again on every lap
 */
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { useLoop } from './loop';

export interface ChaseLoaderProps {
  /** @default 180 */
  size?: number;
  /** Milliseconds for one lap. @default 1900 */
  duration?: number;
}

export function ChaseLoader({ size = 180, duration = 1900 }: ChaseLoaderProps) {
  const theme = useTheme();
  const t = useLoop(duration * 2, { rest: 0.1 });
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size * 0.72, height: size * 0.72, borderRadius: size, borderWidth: 2, borderStyle: 'dashed', borderColor: theme['color-6'] }} />
      <Runner t={t} size={size} body={size * 0.12} lead={64} color={theme['color-11']} />
      <Runner t={t} size={size} body={size * 0.23} lead={0} color={theme['accent-9']} hungry />
    </View>
  );
}

function Runner({ t, size, body, lead, color, hungry = false }: { t: SharedValue<number>; size: number; body: number; lead: number; color: string; hungry?: boolean }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const a = t.value * 720 + lead + (hungry ? Math.sin(t.value * Math.PI * 4) * 20 : 0);
    return { transform: [{ rotate: `${a}deg` }, { translateY: -size * 0.36 }, { translateY: -Math.abs(Math.sin(t.value * Math.PI * (hungry ? 16 : 24))) * body * 0.3 }] };
  });
  const jaw = useAnimatedStyle(() => ({ height: body * (0.1 + (hungry ? 0.16 * Math.abs(Math.sin(t.value * Math.PI * 16)) : 0)) }));
  return (
    <Animated.View style={[{ position: 'absolute', width: body * 1.25, height: body, borderRadius: body / 2, backgroundColor: color }, style]}>
      <View style={{ position: 'absolute', right: body * 0.28, top: body * 0.22, width: body * 0.18, height: body * 0.18, borderRadius: body, backgroundColor: theme['background-strong'] }} />
      <Animated.View style={[{ position: 'absolute', right: 0, top: body * 0.56, width: body * 0.32, borderRadius: 3, backgroundColor: theme.background }, jaw]} />
    </Animated.View>
  );
}
