import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KinoraProvider } from '@kinora/ui/design';

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KinoraProvider defaultTheme="light">
        <Slot />
      </KinoraProvider>
    </GestureHandlerRootView>
  );
}
