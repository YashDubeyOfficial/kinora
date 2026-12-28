/** Shared by the templates: a scrolling page that keeps clear of the notch. */
import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from '../design';

export function Scroller({ children, gap = 20, padding = 16, bottom = 0 }: { children: ReactNode; gap?: number; padding?: number; bottom?: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View flex={1} bg="background">
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap, paddingLeft: insets.left + padding, paddingRight: insets.right + padding, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 + bottom }}>
        {children}
      </ScrollView>
    </View>
  );
}
