/**
 * @title Panes
 * @category Basics
 * @description One column that becomes two on an open foldable, a tablet or a phone on its side. The gap lies right over the fold.
 * @tags foldable, tablet, layout
 * @keep both panes staying mounted, so nothing inside starts again when the screen opens
 */
import type { ComponentProps, ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScreen, YStack } from '../design';

/** From this width there is room for two panes. */
export const WIDE = 600;

/** Whether the screen has room for two panes now. */
export function useWide(minWidth = WIDE): boolean {
  return useScreen().width >= minWidth;
}

export interface PanesProps {
  first: ReactNode;
  second: ReactNode;
  /** Space between the panes when they sit side by side. @default 24 */
  gap?: number;
  /** Space between them when stacked. @default 20 */
  stackGap?: number;
  /** Screen width from which there are two. @default 600 */
  minWidth?: number;
  /**
   * Fill the whole screen with two halves along its longer side, instead of
   * sitting in a page that scrolls. The panes keep clear of the insets
   * themselves. @default false
   */
  fill?: boolean;
}

const HALF: ViewStyle = { flex: 1, minWidth: 0 };

/**
 * In a page that scrolls, give the page even padding plus the side insets. The
 * gap then stays over the fold, even when only one side has a camera to avoid.
 */
export function Panes({ first, second, gap = 24, stackGap = 20, minWidth = WIDE, fill = false }: PanesProps) {
  const { width, height } = useScreen();
  const { left, right } = useSafeAreaInsets();
  const wide = width >= minWidth;
  const side = (extra: number): ViewStyle => ({ flexGrow: 1, flexShrink: 1, flexBasis: Math.max(0, extra), minWidth: 0 });
  const row = wide && (!fill || width >= height);
  return (
    <View style={{ flex: fill ? 1 : undefined, flexDirection: row ? 'row' : 'column', gap: fill ? 0 : wide ? gap : stackGap }}>
      <View style={fill ? HALF : wide ? side(right - left) : undefined}>{first}</View>
      <View style={wide ? (fill ? HALF : side(left - right)) : undefined}>{second}</View>
    </View>
  );
}

/**
 * Fills the screen. While the phone is half folded it uses one half, the right
 * or the lower one, so nothing inside sits on the bend.
 */
export function Half({ children }: { children: ReactNode }) {
  const { posture, width, height } = useScreen();
  const { right, bottom } = useSafeAreaInsets();
  const half: ViewStyle | null = posture !== 'half' ? null : width > height ? { paddingLeft: width / 2, paddingRight: right } : { paddingTop: height / 2, paddingBottom: bottom };
  return <YStack flex={1} bg="background" style={half}>{children}</YStack>;
}

/** Centres one thing on the screen, or on one half of it while the phone is half folded. */
export function Middle(props: ComponentProps<typeof YStack>) {
  return <Half><YStack flex={1} items="center" justify="center" {...props} /></Half>;
}
