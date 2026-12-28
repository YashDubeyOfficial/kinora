import { useFonts } from 'expo-font';
import { useHinge } from 'expo-hinge';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FoldProvider } from '@kinora/ui/design';
import { fontFiles } from '@/lib/fonts';
import { SettingsProvider } from '@/lib/settings';
import { AppShell } from '@/shell/app-shell';

export default function Layout() {
  const [loaded, error] = useFonts(fontFiles);
  const hinge = useHinge();
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SettingsProvider>
          <StatusBar style="auto" />
          <FoldProvider hinge={hinge}>
            <AppShell>
              <Slot />
            </AppShell>
          </FoldProvider>
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
