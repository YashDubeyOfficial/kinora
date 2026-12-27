import { useLocalSearchParams } from 'expo-router';
import { Heading, Paragraph, Text, XStack, YStack } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { docs } from '@/docs';
import { Page } from '@/shell/app-shell';
import { LinkBox } from '@/shell/link';
import { Missing } from '@/shell/missing';
import { useTitle } from '@/shell/web';

export default function Doc() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const at = docs.findIndex((d) => d.slug === page);
  const doc = docs[at];
  useTitle(`${doc?.title ?? 'Not found'} | Kinora`);
  if (!doc) return <Missing />;
  const Body = doc.body;
  const next = docs[at + 1];
  return (
    <Page key={doc.slug}>
      <YStack gap="5">
        <YStack gap="3">
          <Heading level={1}>{doc.title}</Heading>
          <Paragraph fontSize="6" lineHeight={30}>{doc.lead}</Paragraph>
        </YStack>
        <Body />
        {next ? (
          <LinkBox href={`/docs/${next.slug}`} mt="6" p="4" rounded="5" borderWidth={1} borderColor="border-color hover:accent-9">
            <XStack items="center" justify="space-between"><YStack><Text fontSize="3" color="muted">Next</Text><Text fontSize="5" fontWeight="600">{next.title}</Text></YStack><Icon name="arrow-right" /></XStack>
          </LinkBox>
        ) : null}
      </YStack>
    </Page>
  );
}
