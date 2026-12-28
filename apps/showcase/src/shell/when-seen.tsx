import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { isWeb } from './web';

/** Runs what is inside only while it is on screen, so the rest of a long page stays quick. */
export function WhenSeen({ height, children }: { height: number; children: ReactNode }) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const [seen, setSeen] = useState(!isWeb);
  useEffect(() => {
    if (!isWeb) return;
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { rootMargin: '120px' });
    watcher.observe(box.current as unknown as Element);
    return () => watcher.disconnect();
  }, []);
  return <View ref={box} style={{ height, width: '100%', alignItems: 'center' }}>{seen ? children : null}</View>;
}
