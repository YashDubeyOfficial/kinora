/**
 * @title Avatar
 * @category Basics
 * @description A picture or initials in a steady color per name. A group of them fans out when you press it.
 * @tags spring, group
 * @keep the color picked from the name, so one person always looks the same
 */
import { useState } from 'react';
import { Image, Pressable, View as RNView, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { readableOn, spring, Text, useSeriesColors, useTheme } from '../design';

export interface AvatarProps {
  /** Full name. Initials and color come from it. */
  name: string;
  /** Picture. Initials show until it loads. */
  source?: ImageSourcePropType;
  /** Diameter in points. @default 44 */
  size?: number;
  /** Presence dot. */
  status?: 'online' | 'away' | 'offline';
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (name: string) => name.trim().split(/\s+/).map((w) => w[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase();

export function Avatar({ name, source, size = 44, status }: AvatarProps) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const fill = colors[hash(name) % colors.length];
  const dot = Math.max(8, size * 0.27);
  return (
    <RNView accessible accessibilityRole="image" accessibilityLabel={status ? `${name}, ${status}` : name} style={{ width: size, height: size }}>
      <RNView style={{ flex: 1, borderRadius: size / 2, overflow: 'hidden', backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
        <Text fontWeight="600" fontSize={size * 0.38} lineHeight={size * 0.5} style={{ color: readableOn(fill) }}>{initials(name)}</Text>
        {source ? <Image source={source} style={{ position: 'absolute', width: size, height: size }} accessibilityIgnoresInvertColors /> : null}
      </RNView>
      {status ? (
        <RNView style={{ position: 'absolute', right: -1, bottom: -1, width: dot, height: dot, borderRadius: dot / 2, borderWidth: 2, borderColor: theme['background-strong'], backgroundColor: status === 'online' ? theme.good : status === 'away' ? theme.warning : theme['color-8'] }} />
      ) : null}
    </RNView>
  );
}

export interface AvatarGroupProps {
  /** People to show, front to back. */
  people: Omit<AvatarProps, 'size'>[];
  /** Diameter of each avatar. @default 44 */
  size?: number;
  /** How many show before the rest fold into a number. @default 5 */
  max?: number;
}

/** Overlapping avatars. Press to fan them out. */
export function AvatarGroup({ people, size = 44, max = 5 }: AvatarGroupProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const spread = useDerivedValue<number>(() => withSpring(open ? 1 : 0, spring('bouncy')));
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const count = shown.length + (rest > 0 ? 1 : 0);
  const closed = size * 0.68;
  return (
    <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={people.map((p) => p.name).join(', ')} style={{ height: size + 4, width: (count - 1) * (size + 6) + size + 4 }}>
      {shown.map((p, i) => (
        <Slot key={p.name} index={i} z={count - i} spread={spread} closed={closed} size={size} ring={theme['background-strong']}>
          <Avatar {...p} size={size} />
        </Slot>
      ))}
      {rest > 0 ? (
        <Slot index={shown.length} z={0} spread={spread} closed={closed} size={size} ring={theme['background-strong']}>
          <RNView style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme['color-4'], alignItems: 'center', justifyContent: 'center' }}>
            <Text fontSize="3" fontWeight="600" color="muted">{`+${rest}`}</Text>
          </RNView>
        </Slot>
      ) : null}
    </Pressable>
  );
}

function Slot({ index, z, spread, closed, size, ring, children }: { index: number; z: number; spread: SharedValue<number>; closed: number; size: number; ring: string; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: index * (closed + (size + 6 - closed) * spread.value) }] }));
  return <Animated.View style={[{ position: 'absolute', zIndex: z, padding: 2, borderRadius: size, backgroundColor: ring }, style]}>{children}</Animated.View>;
}
