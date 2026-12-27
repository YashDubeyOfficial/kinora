import { useLocalSearchParams } from 'expo-router';
import { Heading, Paragraph, XStack, YStack } from '@kinora/ui/design';
import { byCategory, inSection, sections } from '@/catalog';
import { Page } from '@/shell/app-shell';
import { ItemCard } from '@/shell/detail';
import { Missing } from '@/shell/missing';
import { useTitle } from '@/shell/web';

export default function SectionPage() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const meta = sections.find((s) => s.id === section);
  useTitle(`${meta?.title ?? 'Not found'} | Kinora`);
  if (!meta) return <Missing />;
  return (
    <Page wide>
      <YStack gap="2" mb="6">
        <Heading level={1}>{meta.title}</Heading>
        <Paragraph fontSize="5">{meta.blurb}</Paragraph>
      </YStack>
      <YStack gap="7">
        {byCategory(inSection(meta.id)).map(([category, items]) => (
          <YStack key={category} gap="3">
            <Heading level={4}>{category}</Heading>
            <XStack flexWrap="wrap" gap="3" mx="-2">
              {items.map((i) => <ItemCard key={i.slug} item={i} width={240} />)}
            </XStack>
          </YStack>
        ))}
      </YStack>
    </Page>
  );
}
