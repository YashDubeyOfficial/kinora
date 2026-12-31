import { useEffect, useRef, type ReactNode } from 'react';
import { addLens, shrunk } from './lens';

/** Draws something smaller than it is, without moving where touch lands. */
export function Fitted({ width, height, scale, children }: { width: number; height: number; scale: number; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const now = useRef(scale);
  now.current = scale;
  useEffect(() => addLens(inner.current!, () => (now.current === 1 ? null : shrunk(inner.current!, now.current))), []);
  return (
    <div style={{ width: width * scale, height: height * scale, position: 'relative' }}>
      <div ref={inner} style={{ width, height, transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}
