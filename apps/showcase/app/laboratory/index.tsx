import { useState } from 'react';
import { Heading, Paragraph, Text, useMedia, View, XStack, YStack } from '@kinora/ui/design';
import { Button } from '@kinora/ui/components/button';
import { byCategory, hrefFor } from '@/catalog';
import { Page } from '@/shell/app-shell';
import { experiments, Launcher } from '@/shell/launcher';
import { LinkBox } from '@/shell/link';
import { Phone } from '@/shell/phone';
import { useTitle } from '@/shell/web';

export default function Laboratory() {
  const { gtMd } = useMedia();
  const [open, setOpen] = useState<string | null>(null);
  useTitle('Laboratory | Kinora');
  const at = experiments.findIndex((i) => i.slug === open);
  const item = experiments[at];
  const step = (by: number) => setOpen(experiments[(at + by + experiments.length) % experiments.length].slug);

  if (!gtMd) {
    return (
      <View flex={1}>
        <Launcher open={open} onOpen={setOpen} top={20} />
      </View>
    );
  }
  return (
    <Page wide>
      <XStack gap="8" items="flex-start">
        <YStack flex={1} minW={0} gap="6">
          <YStack gap="3" minH={210}>
            <Heading level={1}>{item ? item.title : 'Laboratory'}</Heading>
            <Paragraph fontSize="5" maxW={520}>{item ? item.description : `${experiments.length} experiments with shaders, physics and touch, all running in one phone. Open one from the phone or from the list.`}</Paragraph>
            {item ? (
              <XStack gap="2" pt="2" flexWrap="wrap">
                <LinkBox href={hrefFor(item)} bg="accent-9 hover:accent-10" rounded="full" px="5" h={44} justify="center"><Text fontWeight="600" color="on-accent">See the code</Text></LinkBox>
                <Button round look="soft" icon="arrow-left" onPress={() => step(-1)}>Previous</Button>
                <Button round look="soft" iconAfter="arrow-right" onPress={() => step(1)}>Next</Button>
              </XStack>
            ) : (
              <XStack pt="2"><Button round icon="shuffle" onPress={() => setOpen(experiments[Math.floor(Math.random() * experiments.length)].slug)}>Surprise me</Button></XStack>
            )}
          </YStack>
          {byCategory(experiments).map(([category, items]) => (
            <YStack key={category} gap="2">
              <Text fontWeight="600" fontSize="3" color="muted">{category}</Text>
              <XStack flexWrap="wrap" gap="2">
                {items.map((i) => {
                  const on = i.slug === open;
                  return (
                    <View key={i.slug} px="3" h={34} justify="center" rounded="full" borderWidth={1} borderColor={on ? 'accent-9' : 'border-color'} bg={on ? 'accent-9' : 'transparent hover:color-3'} onPress={() => setOpen(on ? null : i.slug)} accessibilityRole="button" aria-selected={on}>
                      <Text fontSize="3" color={on ? 'on-accent' : 'color'}>{i.title}</Text>
                    </View>
                  );
                })}
              </XStack>
            </YStack>
          ))}
        </YStack>
        <Phone ink={item?.demo.ink}><Launcher open={open} onOpen={setOpen} /></Phone>
      </XStack>
    </Page>
  );
}
