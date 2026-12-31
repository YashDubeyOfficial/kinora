import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Demo } from '../catalog';
import { useSettings, type Settings } from '../lib/settings';
import { FoldButtons } from './fold-buttons';
import { Device, viewOf } from './phone';

/** The foldable inside the native app. Only the browser can bend it, see `fold-stage.web.tsx`. */
export function FoldStage({ ink, children }: { ink?: Demo['ink']; begin?: Settings['fold']; tall?: number; children: ReactNode }) {
  const { turned, fold, set } = useSettings();
  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      <Device view={viewOf({ device: 'fold', turned, fold })} ink={ink}>{children}</Device>
      <FoldButtons value={fold} onChange={(next) => set({ fold: next })} />
    </View>
  );
}
