/** A clock for things that never stop. */
import { useEffect } from 'react';
import { cancelAnimation, Easing, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

/** Runs from 0 to 1 every `ms`, for ever. Stands still at `rest` when motion is reduced. */
export function useLoop(ms: number, { back = false, rest = 0.5 }: { back?: boolean; rest?: number } = {}): SharedValue<number> {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    t.value = reduced ? rest : 0;
    if (!reduced) t.value = withRepeat(withTiming(1, { duration: ms, easing: back ? Easing.inOut(Easing.quad) : Easing.linear }), -1, back);
    return () => cancelAnimation(t);
  }, [back, ms, reduced, rest, t]);
  return t;
}
