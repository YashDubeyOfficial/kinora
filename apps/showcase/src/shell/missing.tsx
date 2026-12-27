import { Heading, Paragraph, Text, YStack } from '@kinora/ui/design';
import { Page } from './app-shell';
import { LinkBox } from './link';

export function Missing() {
  return (
    <Page>
      <YStack gap="3" items="flex-start">
        <Heading level={2}>There is nothing at this address</Heading>
        <Paragraph>It may have been renamed. Everything Kinora has is in the sidebar.</Paragraph>
        <LinkBox href="/charts">
          <Text color="accent-11" fontWeight="600">Browse charts</Text>
        </LinkBox>
      </YStack>
    </Page>
  );
}
