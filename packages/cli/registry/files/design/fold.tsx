import { createContext, use, useMemo, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/** `flat` is any screen without a hinge. */
export type Posture = 'flat' | 'folded' | 'half' | 'open';

/** The shape `useHinge` from `expo-hinge` returns, so its value can be passed straight in. */
export interface HingeState {
  /** Degrees. 0 is closed and 180 is flat. */
  angle: number;
  status: 'closed' | 'partiallyOpen' | 'fullyOpen' | 'unknown';
}

export interface ScreenShape {
  /** Size of the screen the app is drawn on. */
  width: number;
  height: number;
  posture: Posture;
}

export interface Fold extends ScreenShape {
  /** Degrees between the two halves. 180 on a screen that does not fold. */
  angle: number;
}

// Two contexts, so a hinge on the move only redraws what reads its angle.
const ShapeContext = createContext<ScreenShape | null>(null);
const AngleContext = createContext(180);

function postureOf(hinge: HingeState | null): Posture {
  if (!hinge) return 'flat';
  if (hinge.status === 'closed') return 'folded';
  if (hinge.status === 'partiallyOpen') return 'half';
  if (hinge.status === 'fullyOpen') return 'open';
  // Android cannot tell a closed hinge from an unknown one, but it still knows the angle.
  return hinge.angle < 20 ? 'folded' : 'flat';
}

export interface FoldProviderProps {
  /** What `useHinge()` from `expo-hinge` returns. Leave it out on devices that do not fold. */
  hinge?: HingeState | null;
  /** Size of the area below, when it is not the whole window. */
  width?: number;
  height?: number;
  children: ReactNode;
}

/** Tells everything below how big the screen is and how far it is folded. */
export function FoldProvider({ hinge = null, width, height, children }: FoldProviderProps) {
  const screen = useWindowDimensions();
  const w = width ?? screen.width;
  const h = height ?? screen.height;
  const posture = postureOf(hinge);
  const value = useMemo(() => ({ width: w, height: h, posture }), [w, h, posture]);
  return (
    <ShapeContext value={value}>
      <AngleContext value={hinge?.angle ?? 180}>{children}</AngleContext>
    </ShapeContext>
  );
}

/** The screen's size and posture. Use this one for layout, because it stays the same while the hinge turns. */
export function useScreen(): ScreenShape {
  const given = use(ShapeContext);
  const { width, height } = useWindowDimensions();
  return given ?? { width, height, posture: 'flat' };
}

/** `useScreen` with the hinge angle, for effects that follow the fold. It updates all the time while the hinge turns. */
export function useFold(): Fold {
  return { ...useScreen(), angle: use(AngleContext) };
}
