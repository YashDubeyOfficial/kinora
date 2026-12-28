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

export interface Fold {
  /** Size of the screen the app is drawn on. */
  width: number;
  height: number;
  posture: Posture;
  /** Degrees between the two halves. 180 on a screen that does not fold. */
  angle: number;
}

const FoldContext = createContext<Fold | null>(null);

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
  const angle = hinge?.angle ?? 180;
  const value = useMemo(() => ({ width: w, height: h, posture, angle }), [w, h, posture, angle]);
  return <FoldContext value={value}>{children}</FoldContext>;
}

/**
 * The screen's size, posture and hinge angle. Choose layouts by size, and use
 * the posture and angle for effects, because the angle changes all the time.
 */
export function useFold(): Fold {
  const given = use(FoldContext);
  const { width, height } = useWindowDimensions();
  return given ?? { width, height, posture: 'flat', angle: 180 };
}
