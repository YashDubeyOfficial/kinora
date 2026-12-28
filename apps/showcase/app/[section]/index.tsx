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
  // Whole screens read better side by side than one or two to a heading.
  const groups: [string | null, ReturnType<typeof inSection>][] = meta.id === 'templates' ? [[null, inSection(meta.id)]] : byCategory(inSection(meta.id));
  return (
    <Page key={meta.id} wide>
      <YStack gap="2" mb="6">
        <Heading level={1}>{meta.title}</Heading>
        <Paragraph fontSize="5">{meta.blurb}</Paragraph>
      </YStack>
      <YStack gap="7">
        {groups.map(([category, items]) => (
          <YStack key={category ?? 'all'} gap="3">
            {category ? <Heading level={4}>{category}</Heading> : null}
            <XStack flexWrap="wrap" rowGap="3" mx="-2">
              {items.map((i) => <ItemCard key={i.slug} item={i} />)}
            </XStack>
          </YStack>
        ))}
      </YStack>
    </Page>
  );
}
