import type { ReactNode } from 'react';

/** Draws something smaller. Only the browser needs it, see `fitted.web.tsx`. */
export function Fitted({ children }: { width: number; height: number; scale: number; children: ReactNode }) {
  return <>{children}</>;
}
