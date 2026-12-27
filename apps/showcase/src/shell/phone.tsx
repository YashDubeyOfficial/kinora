import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View as RNView } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Text, useTheme, View } from '@kinora/ui/design';
import type { Demo } from '../catalog';

export const PHONE = { width: 366, height: 744, bezel: 9, radius: 54 };
const INSETS = { top: 50, bottom: 26, left: 0, right: 0 };

/** The device around every preview. The screen inside is live, not a video. */
export function Phone({ children, ink, height = PHONE.height }: { children: ReactNode; ink?: 'light' | 'dark'; height?: number }) {
  const theme = useTheme();
  const color = ink === 'light' ? '#ffffff' : ink === 'dark' ? '#111111' : theme.color;
  return (
    <RNView style={[styles.body, { height, boxShadow: `0 1px 0 ${theme['color-6']} inset, 0 30px 60px -20px ${theme['shadow-color']}` }]}>
      <RNView style={[styles.screen, { backgroundColor: theme.background }]}>
        <SafeAreaInsetsContext.Provider value={INSETS}>{children}</SafeAreaInsetsContext.Provider>
        <RNView pointerEvents="none" style={styles.status}>
          <Text fontSize="3" fontWeight="600" style={{ color, width: 60, textAlign: 'center' }}>
            9:41
          </Text>
          <RNView style={styles.island} />
          <RNView style={{ width: 60, flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
            <RNView style={{ flexDirection: 'row', gap: 1.5, alignItems: 'flex-end' }}>
              {[4, 6, 8, 10].map((h) => (
                <RNView key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: color }} />
              ))}
            </RNView>
            <RNView style={{ width: 22, height: 11, borderRadius: 3.5, borderWidth: 1, borderColor: color, padding: 1.5 }}>
              <RNView style={{ flex: 1, width: '78%', borderRadius: 1.5, backgroundColor: color }} />
            </RNView>
          </RNView>
        </RNView>
        <RNView pointerEvents="none" style={[styles.home, { backgroundColor: color }]} />
      </RNView>
    </RNView>
  );
}

/** Places a preview on a screen the way its `frame` asks for. */
export function Screen({ frame = 'scroll', inset = true, children }: { frame?: Demo['frame']; inset?: boolean; children: ReactNode }) {
  if (frame === 'fill') return <RNView style={StyleSheet.absoluteFill}>{children}</RNView>;
  return (
    <ScrollView
      style={StyleSheet.absoluteFill}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 12, paddingTop: inset ? INSETS.top + 8 : 12, paddingBottom: inset ? INSETS.bottom + 8 : 12 }}
    >
      <View gap="3">{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: PHONE.width, padding: PHONE.bezel, borderRadius: PHONE.radius, backgroundColor: '#151514', borderWidth: 1, borderColor: '#3a3a38' },
  screen: { flex: 1, borderRadius: PHONE.radius - PHONE.bezel, overflow: 'hidden' },
  status: { position: 'absolute', top: 0, left: 0, right: 0, height: 50, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  island: { width: 96, height: 28, borderRadius: 14, backgroundColor: '#000000' },
  home: { position: 'absolute', bottom: 8, alignSelf: 'center', width: 124, height: 4.5, borderRadius: 3, opacity: 0.85 },
});
