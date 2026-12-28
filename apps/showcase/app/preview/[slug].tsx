import { useLocalSearchParams } from 'expo-router';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from '@kinora/ui/design';
import { findItem } from '@/catalog';
import { Dressed } from '@/lib/settings';
import { defaultsOf } from '@/shell/knobs';
import { LinkBox } from '@/shell/link';
import { Missing } from '@/shell/missing';
import { Screen } from '@/shell/phone';
import { isWeb } from '@/shell/web';
import { Icon } from '@kinora/ui/components/icon';

/** One preview on the whole screen, for phones and for screenshots. */
export default function Preview() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const item = findItem(slug);
  if (!item) return <Missing />;
  return (
    <Dressed id={item.slug}>
    <View flex={1} bg="background">
      <SafeAreaInsetsContext.Provider value={isWeb ? insets : { ...insets, top: insets.top + 48 }}>
        <Screen frame={item.demo.frame} inset={false}>{item.demo.render(defaultsOf(item.demo.controls), 0)}</Screen>
      </SafeAreaInsetsContext.Provider>
      {isWeb ? null : (
        <LinkBox href={`/${item.section}/${item.slug}`} position="absolute" top={insets.top + 8} left={12} w={38} h={38} rounded="full" bg="background-strong" items="center" justify="center" accessibilityLabel="Back">
          <Icon name="chevron-left" />
        </LinkBox>
      )}
    </View>
    </Dressed>
  );
}
