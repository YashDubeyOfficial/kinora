import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { DEFAULT_ACCENT, Heading, spring, useTheme, XStack } from '@kinora/ui/design';
import { brand } from '../lib/brand';

const LEAVES = [-64, -40, -16, 8, 32];

/** A fan of frames, like the picture reel in a Kinora viewer. It opens on hover. */
export function Mark({ size = 28 }: { size?: number }) {
  const theme = useTheme();
  const open = useSharedValue(1);
  return (
    <View
      style={{ width: size, height: size }}
      onPointerEnter={() => (open.value = withSpring(1.28, spring('bouncy')))}
      onPointerLeave={() => (open.value = withSpring(1, spring('bouncy')))}
    >
      {LEAVES.map((angle, i) => (
        <Leaf key={angle} angle={angle} open={open} size={size} color={i === LEAVES.length - 1 ? DEFAULT_ACCENT : theme.color} opacity={i === LEAVES.length - 1 ? 1 : 0.24 + i * 0.2} />
      ))}
    </View>
  );
}

function Leaf({ angle, open, size, color, opacity }: { angle: number; open: { value: number }; size: number; color: string; opacity: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle * open.value}deg` }] }));
  return (
    <Animated.View
      style={[{ position: 'absolute', left: size * 0.42, bottom: size * 0.14, width: size * 0.17, height: size * 0.76, borderRadius: size * 0.06, backgroundColor: color, opacity, transformOrigin: '50% 100%' }, style]}
    />
  );
}

export function Wordmark() {
  return (
    <XStack items="center" gap="2">
      <Mark size={26} />
      <Heading level={4}>{brand.name}</Heading>
    </XStack>
  );
}
