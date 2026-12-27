import { Easing, linear, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/** Motion is named by feel. `bounce` 0 settles without overshoot, 0.4 is playful. */
export interface MotionToken {
  duration: number;
  bounce: number;
}

export const defaultAnimations = {
  quickest: { duration: 120, bounce: 0 },
  quicker: { duration: 180, bounce: 0 },
  quick: { duration: 260, bounce: 0 },
  medium: { duration: 380, bounce: 0.05 },
  slow: { duration: 560, bounce: 0.05 },
  lazy: { duration: 820, bounce: 0 },
  snappy: { duration: 320, bounce: 0.18 },
  bouncy: { duration: 520, bounce: 0.32 },
  superBouncy: { duration: 720, bounce: 0.5 },
} satisfies Record<string, MotionToken>;

export type MotionName = keyof typeof defaultAnimations;

/** Spring settings for `withSpring`, from a motion token. */
export function spring(motion: MotionName | MotionToken = 'medium'): WithSpringConfig {
  'worklet';
  const m = typeof motion === 'string' ? defaultAnimations[motion] : motion;
  // Undamped angular frequency for the perceptual duration, then damping from bounce.
  const w = (2 * Math.PI) / (m.duration / 1000);
  return { mass: 1, stiffness: w * w, damping: 2 * (1 - m.bounce) * w };
}

export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  standard: Easing.bezier(0.2, 0, 0, 1),
};

/** Timing settings for `withTiming`, on the library's ease-out curve. */
export function timing(duration = 700): WithTimingConfig {
  return { duration, easing: ease.out };
}

const cache = new Map<string, { transitionDuration: number; transitionTimingFunction: ReturnType<typeof linear> }>();

/** The same spring, sampled into a CSS `linear()` curve for style transitions. */
export function cssTransition(motion: MotionToken) {
  const key = `${motion.duration}/${motion.bounce}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const total = motion.duration * (1.5 + motion.bounce * 2);
  const w = (2 * Math.PI) / motion.duration;
  const zeta = 1 - motion.bounce;
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta));
  const points = Array.from({ length: 25 }, (_, i) => {
    if (i === 0) return 0;
    if (i === 24) return 1;
    const t = (i / 24) * total;
    if (zeta >= 0.999) return +(1 - Math.exp(-w * t) * (1 + w * t)).toFixed(4);
    return +(1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t))).toFixed(4);
  });
  const value = { transitionDuration: total, transitionTimingFunction: linear(...points) };
  cache.set(key, value);
  return value;
}
