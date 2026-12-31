import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View as RNView } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { FoldProvider, Text, useTheme, View, XStack, type HingeState } from '@kinora/ui/design';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import type { Demo } from '../catalog';
import { useSettings, type Settings } from '../lib/settings';
import { Fitted } from './fitted';
import { TurnGlyph } from './fold-buttons';
import { isWeb, webStyle } from './web';

const BEZEL = 9;

type Four = [number, number, number, number];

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
  /** Frame at the top, right, bottom and left, when it is not the same thin one all round. */
  bezels?: Four;
  /** Corners of the screen from the top left, clockwise, when they differ. */
  corners?: Four;
}

export const HINGES: Record<Settings['fold'], HingeState> = {
  folded: { angle: 0, status: 'closed' },
  half: { angle: 130, status: 'partiallyOpen' },
  open: { angle: 180, status: 'fullyOpen' },
};

export function viewOf({ device, turned, fold }: Pick<Settings, 'device' | 'turned' | 'fold'>): DeviceView {
  if (device === 'tablet') {
    const [width, height] = turned ? [1024, 768] : [768, 1024];
    return { width, height, radius: 36, insets: { top: 32, bottom: 22, left: 0, right: 0 }, island: null, crease: null, hinge: null, wide: true };
  }
  if (device === 'fold') {
    // Sizes of the iPhone Duo in points: a small outer screen, and an inner one with the hinge across its longer side.
    const closed = fold === 'folded';
    const [long, short] = closed ? [678, 466] : [951, 669];
    const across = !closed !== turned;
    return {
      width: across ? long : short,
      height: across ? short : long,
      radius: 55,
      // Its clock and camera sit in a strip on one side, which moves to the top when it is turned.
      insets: turned ? { top: 82, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 34, left: 0, right: 84 },
      island: null,
      crease: closed ? null : across ? 'vertical' : 'horizontal',
      hinge: HINGES[fold],
      wide: true,
      folds: true,
      // Closed, the frame and the screen's corners are tighter along the hinge.
      bezels: !closed ? [20, 20, 20, 20] : turned ? [15, 15.5, 14.5, 15.5] : [15.5, 15, 15.5, 14.5],
      corners: !closed ? undefined : turned ? [59, 59, 8, 8] : [8, 59, 59, 8],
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
  const theme = useTheme();
  return (
    <XStack gap="2" flexWrap="wrap" items="center" justify="center" px="3">
      <SegmentedControl
        size="sm"
        value={device}
        onValueChange={(next) => set({ device: next })}
        options={[{ value: 'phone', label: 'Phone' }, { value: 'fold', label: 'Foldable' }, { value: 'tablet', label: 'Tablet' }]}
      />
      {device === 'fold' && isWeb ? null : <View w={32} h={32} items="center" justify="center" rounded="full" bg={turned ? 'accent-3' : 'color-3 hover:color-4'} onPress={() => set({ turned: !turned })} accessibilityRole="button" accessibilityLabel="Turn the device" aria-pressed={turned}>
        <TurnGlyph size={20} color={theme[turned ? 'accent-11' : 'color'] ?? '#000'} />
      </View>}
    </XStack>
  );
}

/** What the page needs around a tall device: the bars above and below it. */
const AROUND = 246;

/** How small a device is drawn so all of it can be seen at once. */
export function useFit(width: number, height: number, room: number, most?: number): number {
  const { height: tall } = useWindowDimensions();
  if (!room) return 1;
  return Math.min(1, room / width, (most ?? Math.max(420, tall - AROUND)) / height);
}

/** Room for a device in any window. In the browser a wide one shrinks to fit, and in the app it scrolls sideways. */
export function DeviceRoom({ view, children }: { view: DeviceView; children: ReactNode }) {
  const [room, setRoom] = useState(0);
  const [full, tall] = [view.width + BEZEL * 2, view.height + BEZEL * 2];
  const fit = useFit(full, tall, room);
  if (!view.wide) return <RNView style={{ width: '100%', maxWidth: full, paddingBottom: 16 }}>{children}</RNView>;
  if (view.folds && isWeb) return <RNView style={{ width: '100%' }}>{children}</RNView>;
  return (
    <RNView onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ width: '100%', alignItems: 'center' }}>
      {isWeb ? (
        <Fitted width={full} height={tall} scale={fit}>{children}</Fitted>
      ) : (
        <ScrollView horizontal alwaysBounceHorizontal={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 60 }}>
          <RNView style={{ width: view.folds ? view.width + 40 : full }}>{children}</RNView>
        </ScrollView>
      )}
    </RNView>
  );
}

/** The device around every preview. The screen inside is live, not a video. */
export function Device({ children, ink, view }: { children: ReactNode; ink?: 'light' | 'dark'; view: DeviceView }) {
  const theme = useTheme();
  const color = ink === 'light' ? '#ffffff' : ink === 'dark' ? '#111111' : theme.color;
  const [top, right, bottom, left] = view.bezels ?? [BEZEL, BEZEL, BEZEL, BEZEL];
  const [tl, tr, br, bl] = view.corners ?? [view.radius, view.radius, view.radius, view.radius];
  const round = (out: number) => ({ borderTopLeftRadius: tl + out, borderTopRightRadius: tr + out, borderBottomRightRadius: br + out, borderBottomLeftRadius: bl + out });
  // The frame shrinks in a narrow window, so the preview is told the width it really has.
  const [width, setWidth] = useState(view.width);
  useEffect(() => setWidth(view.width), [view.width]);
  return (
    <RNView style={[styles.body, { maxWidth: view.width + left + right, height: view.height + top + bottom, paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left }, round(view.bezels ? 15 : BEZEL), view.folds ? null : [styles.edge, { boxShadow: `0 1px 0 ${theme['color-6']} inset, 0 30px 60px -20px ${theme['shadow-color']}` }]]}>
      <RNView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.screen, round(0), { backgroundColor: theme.background }]}>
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
            <Signal color={color} />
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

/** Wi-Fi inside a ring that shows the charge. */
function Signal({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30" fill="none" stroke={color} strokeLinecap="round">
      <Circle cx={15} cy={15} r={12.5} strokeWidth={2.2} strokeDasharray="60 78.5" transform="rotate(135 15 15)" />
      <Path d="M9.8 13.300a7.5 7.5 0 0 1 10.4 0M12.2 16.100a4 4 0 0 1 5.6 0" strokeWidth={1.9} />
      <Circle cx={15} cy={18.9} r={1.1} fill={color} stroke="none" />
    </Svg>
  );
}

/** An upright phone, whatever device is chosen elsewhere. */
export function Phone({ children, ink }: { children: ReactNode; ink?: 'light' | 'dark' }) {
  return <Device view={PHONE} ink={ink}>{children}</Device>;
}

/** The soft line a folding screen shows, darker while it is bent. */
function Crease({ axis, deep }: { axis: 'vertical' | 'horizontal'; deep: boolean }) {
  const upright = axis === 'vertical';
  const size = deep ? 90 : 18;
  const shade = deep ? 0.07 : 0.03;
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
  body: { width: '100%', backgroundColor: '#050506' },
  edge: { borderWidth: 1, borderColor: '#3a3b3e' },
  screen: { flex: 1, overflow: 'hidden' },
  status: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  strip: { position: 'absolute', top: 28, right: 0, width: 84, alignItems: 'center', gap: 10 },
  camera: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#000000', marginBottom: 6 },
  island: { width: 96, height: 28, borderRadius: 14, backgroundColor: '#000000' },
  home: { position: 'absolute', bottom: 8, alignSelf: 'center', width: 124, height: 4.5, borderRadius: 3, opacity: 0.85 },
});
