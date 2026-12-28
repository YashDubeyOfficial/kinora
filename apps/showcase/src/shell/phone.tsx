import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View as RNView } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';
import { FoldProvider, Text, useTheme, View, XStack, type HingeState } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import type { Demo } from '../catalog';
import { useSettings, type Settings } from '../lib/settings';
import { webStyle } from './web';

export const BEZEL = 9;

export interface DeviceView {
  /** Size of the screen, without the frame. */
  width: number;
  height: number;
  radius: number;
  insets: EdgeInsets;
  island: 'top' | 'left' | null;
  /** Where the crease runs, when there is one to see. */
  crease: 'vertical' | 'horizontal' | null;
  hinge: HingeState | null;
  /** Too wide to sit beside the text. */
  wide: boolean;
  /** Drawn by `FoldStage`, which bends it. */
  folds?: boolean;
  /** Frame along the hinge ends, when it differs from the sides. */
  slim?: number;
}

export const HINGES: Record<Settings['fold'], HingeState> = {
  folded: { angle: 0, status: 'closed' },
  half: { angle: 111, status: 'partiallyOpen' },
  open: { angle: 180, status: 'fullyOpen' },
};

export function viewOf({ device, turned, fold }: Pick<Settings, 'device' | 'turned' | 'fold'>): DeviceView {
  if (device === 'tablet') {
    const [width, height] = turned ? [1024, 768] : [768, 1024];
    return { width, height, radius: 36, insets: { top: 32, bottom: 22, left: 0, right: 0 }, island: null, crease: null, hinge: null, wide: true };
  }
  if (device === 'fold') {
    // Sizes of the iPhone Duo: a small outer screen, and an inner one with the hinge across its longer side.
    const [long, short] = fold === 'folded' ? [678, 466] : [951, 669];
    const across = (fold !== 'folded') !== turned;
    return {
      width: across ? long : short,
      height: across ? short : long,
      radius: 48,
      // Its clock and camera sit in a strip on one side, which moves to the top when it is turned.
      insets: turned ? { top: 82, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 34, left: 0, right: 84 },
      island: null,
      crease: fold === 'folded' ? null : across ? 'vertical' : 'horizontal',
      hinge: HINGES[fold],
      wide: true,
      folds: true,
      // Closed, the frame is exactly half of the open one.
      slim: fold === 'folded' ? 4.5 : undefined,
    };
  }
  return turned
    ? { width: 726, height: 348, radius: 45, insets: { top: 0, bottom: 20, left: 50, right: 50 }, island: 'left', crease: null, hinge: null, wide: true }
    : PHONE;
}

const PHONE: DeviceView = { width: 348, height: 726, radius: 45, insets: { top: 50, bottom: 26, left: 0, right: 0 }, island: 'top', crease: null, hinge: null, wide: false };

/** The device the visitor chose. A foldable takes the room it needs when open. */
export function useDeviceView(): DeviceView {
  const { device, turned } = useSettings();
  return viewOf({ device, turned, fold: 'open' });
}

/** Chooses the device under the preview, and turns it. */
export function ViewOptions() {
  const { device, turned, set } = useSettings();
  return (
    <XStack gap="2" flexWrap="wrap" items="center" justify="center" px="3">
      <SegmentedControl
        size="sm"
        value={device}
        onValueChange={(next) => set({ device: next })}
        options={[{ value: 'phone', label: 'Phone' }, { value: 'fold', label: 'Foldable' }, { value: 'tablet', label: 'Tablet' }]}
      />
      <View w={32} h={32} items="center" justify="center" rounded="full" bg={turned ? 'accent-3' : 'color-3 hover:color-4'} onPress={() => set({ turned: !turned })} accessibilityRole="button" accessibilityLabel="Turn the device" aria-pressed={turned}>
        <Icon name="turn" size={16} color={turned ? 'accent-11' : 'color'} />
      </View>
    </XStack>
  );
}

/**
 * Room for a device in any window. Touch only lands in the right place at true
 * size, so a device that is too wide scrolls sideways instead of shrinking.
 */
export function DeviceRoom({ view, children }: { view: DeviceView; children: ReactNode }) {
  const [room, setRoom] = useState(0);
  const full = view.width + BEZEL * 2;
  const over = view.wide && room > 0 && room < full;
  return (
    <RNView onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ width: '100%' }}>
      {over ? <Text fontSize="3" color="muted" style={{ textAlign: 'center', marginBottom: 10 }}>Swipe here to see the rest of the screen</Text> : null}
      <ScrollView
        horizontal
        alwaysBounceHorizontal={false}
        showsHorizontalScrollIndicator={over}
        style={{ marginTop: over ? -34 : 0, marginBottom: -44 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: over ? 34 : 0, paddingBottom: 60 }}
      >
        <RNView style={{ width: view.wide || room === 0 ? full : Math.min(full, room) }}>{children}</RNView>
      </ScrollView>
    </RNView>
  );
}

/** The device around every preview. The screen inside is live, not a video. */
export function Device({ children, ink, view }: { children: ReactNode; ink?: 'light' | 'dark'; view: DeviceView }) {
  const theme = useTheme();
  const color = ink === 'light' ? '#ffffff' : ink === 'dark' ? '#111111' : theme.color;
  const slim = view.slim ?? BEZEL;
  // Turned, a closed foldable is wider than tall and its hinge runs along the top.
  const upright = view.slim !== undefined && view.width > view.height;
  // The frame shrinks in a narrow window, so the preview is told the width it really has.
  const [width, setWidth] = useState(view.width);
  return (
    <RNView style={[styles.body, { maxWidth: view.width + (upright ? slim : BEZEL) * 2, height: view.height + (upright ? BEZEL : slim) * 2, paddingHorizontal: upright ? slim : BEZEL, paddingVertical: upright ? BEZEL : slim, borderRadius: view.radius + BEZEL, boxShadow: `0 1px 0 ${theme['color-6']} inset, 0 30px 60px -20px ${theme['shadow-color']}` }]}>
      <RNView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.screen, { borderRadius: view.radius, backgroundColor: theme.background }]}>
        <SafeAreaInsetsContext.Provider value={view.insets}>
          <FoldProvider width={width} height={view.height} hinge={view.hinge}>
            {children}
          </FoldProvider>
        </SafeAreaInsetsContext.Provider>
        {view.crease ? <Crease axis={view.crease} deep={view.hinge?.status === 'partiallyOpen'} /> : null}
        {view.island === 'left' ? (
          <RNView pointerEvents="none" style={[styles.island, { position: 'absolute', left: 11, top: '50%', width: 28, height: 96, marginTop: -48 }]} />
        ) : view.insets.right > 80 ? (
          <RNView pointerEvents="none" style={styles.strip}>
            {view.hinge?.status === 'closed' ? <RNView style={styles.camera} /> : null}
            <Text fontSize="3" fontWeight="600" style={{ color }}>9:41</Text>
            <Battery color={color} />
          </RNView>
        ) : (
          <RNView pointerEvents="none" style={[styles.status, { height: view.insets.top }]}>
            <Text fontSize="3" fontWeight="600" style={{ color, width: 60, textAlign: 'center' }}>
              9:41
            </Text>
            {view.island ? <RNView style={styles.island} /> : null}
            <RNView style={{ width: 60, flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
              <RNView style={{ flexDirection: 'row', gap: 1.5, alignItems: 'flex-end' }}>
                {[4, 6, 8, 10].map((h) => (
                  <RNView key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: color }} />
                ))}
              </RNView>
              <Battery color={color} />
            </RNView>
          </RNView>
        )}
        <RNView pointerEvents="none" style={[styles.home, { backgroundColor: color }]} />
      </RNView>
    </RNView>
  );
}

function Battery({ color }: { color: string }) {
  return (
    <RNView style={{ width: 22, height: 11, borderRadius: 3.5, borderWidth: 1, borderColor: color, padding: 1.5 }}>
      <RNView style={{ flex: 1, width: '78%', borderRadius: 1.5, backgroundColor: color }} />
    </RNView>
  );
}

/** An upright phone, whatever device is chosen elsewhere. */
export function Phone({ children, ink }: { children: ReactNode; ink?: 'light' | 'dark' }) {
  return <Device view={PHONE} ink={ink}>{children}</Device>;
}

/** The soft line a folding screen shows, darker while it is bent. */
function Crease({ axis, deep }: { axis: 'vertical' | 'horizontal'; deep: boolean }) {
  const upright = axis === 'vertical';
  const size = deep ? 120 : 18;
  const shade = deep ? 0.2 : 0.05;
  return (
    <RNView
      pointerEvents="none"
      style={[
        { position: 'absolute' },
        upright ? { top: 0, bottom: 0, left: '50%', width: size, marginLeft: -size / 2 } : { left: 0, right: 0, top: '50%', height: size, marginTop: -size / 2 },
        webStyle({ backgroundImage: `linear-gradient(${upright ? 90 : 180}deg, transparent, rgba(0, 0, 0, ${shade}) 50%, rgba(255, 255, 255, ${shade}) 50%, transparent)` }),
      ]}
    />
  );
}

/** Places a preview on a screen the way its `frame` asks for. */
export function Screen({ frame = 'scroll', inset = true, children }: { frame?: Demo['frame']; inset?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  if (frame === 'fill') return <RNView style={StyleSheet.absoluteFill}>{children}</RNView>;
  return (
    <ScrollView
      style={StyleSheet.absoluteFill}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 12, paddingTop: inset ? insets.top + 8 : 12, paddingBottom: inset ? insets.bottom + 8 : 12, paddingLeft: 12 + (inset ? insets.left : 0), paddingRight: 12 + (inset ? insets.right : 0) }}
    >
      <View gap="3">{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', backgroundColor: '#151514', borderWidth: 1, borderColor: '#3a3a38' },
  screen: { flex: 1, overflow: 'hidden' },
  status: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  strip: { position: 'absolute', top: 28, right: 0, width: 84, alignItems: 'center', gap: 10 },
  camera: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#000000', marginBottom: 6 },
  island: { width: 96, height: 28, borderRadius: 14, backgroundColor: '#000000' },
  home: { position: 'absolute', bottom: 8, alignSelf: 'center', width: 124, height: 4.5, borderRadius: 3, opacity: 0.85 },
});
