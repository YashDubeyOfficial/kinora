import { Image } from 'react-native';
import { Text, View } from '@kinora/ui/design';
import type { CatalogItem } from '../catalog';
import { thumbs } from '../generated/thumbs';

/** Still of the preview, captured by scripts/capture-thumbs.mjs. */
export function Thumb({ item }: { item: CatalogItem }) {
  const source = thumbs[item.slug];
  return (
    <View aspectRatio={item.section === 'templates' ? 0.5 : 1.2} rounded="6" overflow="hidden" bg="color-3" borderWidth={1} borderColor="border-color" items="center" justify="center">
      {source ? <Image source={source} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text fontFamily="heading" fontSize="7" color="color-8">{item.title.slice(0, 2)}</Text>}
    </View>
  );
}
