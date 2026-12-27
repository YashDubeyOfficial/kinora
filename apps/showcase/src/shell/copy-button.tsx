import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Text, View } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';

export function CopyButton({ value, label = 'Copy', solid = false }: { value: string; label?: string; solid?: boolean }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <View
      flexDirection="row"
      items="center"
      gap="1.5"
      h={32}
      px="3"
      rounded="3"
      bg={solid ? 'accent-9 hover:accent-10' : 'color-3 hover:color-4 press:color-5'}
      transition="quicker"
      onPress={() => {
        void Clipboard.setStringAsync(value).then(() => setCopied(true));
      }}
      accessibilityRole="button"
      accessibilityLabel={copied ? 'Copied' : label}
    >
      <Animated.View key={copied ? 'done' : 'idle'} entering={ZoomIn.springify().damping(16)}>
        <Icon name={copied ? 'check' : 'copy'} size={15} color={solid ? 'on-accent' : 'color'} />
      </Animated.View>
      <Text fontSize="2" fontWeight="600" color={solid ? 'on-accent' : 'color'}>
        {copied ? 'Copied' : label}
      </Text>
    </View>
  );
}
