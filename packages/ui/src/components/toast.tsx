/**
 * @title Toast
 * @category Feedback
 * @description Short messages that stack like cards at the top of the screen. Flick one up to dismiss it.
 * @tags gesture, spring, stack
 * @keep older toasts shrinking behind the newest one, and the timer pausing while you hold it
 */
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeOutUp, SlideInUp, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useConfig, useTheme } from '../design';
import { Icon } from './icon';

export interface ToastOptions {
  title: string;
  message?: string;
  /** @default 'info' */
  tone?: 'info' | 'good' | 'critical';
  /** Milliseconds on screen. @default 3600 */
  duration?: number;
}
interface Entry extends ToastOptions {
  id: number;
}

const ToastContext = createContext<(options: ToastOptions) => void>(() => {
  throw new Error('useToast needs a ToastProvider above it');
});

/** Returns a function that shows a toast. */
export const useToast = () => use(ToastContext);

export interface ToastProviderProps {
  children: ReactNode;
  /** How many stay visible at once. @default 3 */
  visible?: number;
}

/** Put it once around your screens. Toasts draw on top of them. */
export function ToastProvider({ children, visible = 3 }: ToastProviderProps) {
  const [list, setList] = useState<Entry[]>([]);
  const next = useRef(0);
  const insets = useSafeAreaInsets();
  const show = useCallback((options: ToastOptions) => setList((l) => [{ ...options, id: next.current++ }, ...l].slice(0, visible + 1)), [visible]);
  const remove = useCallback((id: number) => setList((l) => l.filter((t) => t.id !== id)), []);
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext value={value}>
      <RNView style={{ flex: 1 }}>
        {children}
        <RNView pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 12, right: 12, height: 120, zIndex: 100 }}>
          {list.map((t, i) => (
            <Toast key={t.id} entry={t} depth={i} hidden={i >= visible} onRemove={remove} total={list.length} />
          ))}
        </RNView>
      </RNView>
    </ToastContext>
  );
}

function Toast({ entry, depth, hidden, total, onRemove }: { entry: Entry; depth: number; hidden: boolean; total: number; onRemove: (id: number) => void }) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const [held, setHeld] = useState(false);
  const drag = useSharedValue(0);
  const back = useDerivedValue(() => withSpring(depth, spring('medium')));
  const seen = useDerivedValue(() => withTiming(hidden ? 0 : 1, { duration: 200 }));
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => onRemove(entry.id), entry.duration ?? 3600);
    return () => clearTimeout(timer);
  }, [held, entry]);
  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      scheduleOnRN(setHeld, true);
    },
    onUpdate: (e) => {
      'worklet';
      drag.value = e.translationY > 0 ? Math.sqrt(e.translationY) * 2.4 : e.translationY;
    },
    onDeactivate: (e) => {
      'worklet';
      if (drag.value < -26 || e.velocityY < -500) {
        drag.value = withTiming(-140, { duration: 160 });
        scheduleOnRN(onRemove, entry.id);
      } else drag.value = withSpring(0, spring('bouncy'));
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setHeld, false);
    },
  });
  const style = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateY: drag.value + back.value * 11 }, { scale: 1 - back.value * 0.055 }] }));
  const tone = entry.tone ?? 'info';
  return (
    <GestureDetector gesture={pan}>
      <Animated.View entering={SlideInUp.springify().damping(17).stiffness(190)} exiting={FadeOutUp.duration(180)} accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ position: 'absolute', left: 0, right: 0, zIndex: total - depth }}>
        <Animated.View style={[{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 58, paddingHorizontal: 16, paddingVertical: 11, borderRadius: tokens.radius['6'], backgroundColor: theme['background-strong'], borderWidth: 1, borderColor: theme['border-color'], boxShadow: `0 10px 28px -8px ${theme['shadow-color']}` }, style]}>
          <Icon name={tone === 'good' ? 'check' : tone === 'critical' ? 'alert' : 'bell'} size={19} color={tone === 'good' ? 'good' : tone === 'critical' ? 'critical' : 'accent-9'} />
          <RNView style={{ flex: 1 }}>
            <Text fontSize="3" fontWeight="600">{entry.title}</Text>
            {entry.message ? <Text fontSize="3" color="muted" numberOfLines={2}>{entry.message}</Text> : null}
          </RNView>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
