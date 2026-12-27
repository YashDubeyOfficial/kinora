import { styled, Text, View } from './styled';

export const XStack = styled(View, { displayName: 'XStack', flexDirection: 'row' });
export const YStack = styled(View, { displayName: 'YStack', flexDirection: 'column' });
export const ZStack = styled(View, { displayName: 'ZStack', position: 'relative' });

export const Heading = styled(Text, {
  displayName: 'Heading',
  fontFamily: 'heading',
  fontWeight: '700',
  variants: {
    level: {
      1: { fontSize: '10' },
      2: { fontSize: '8' },
      3: { fontSize: '6' },
      4: { fontSize: '5' },
    },
  },
  defaultVariants: { level: 2 },
});

export const Paragraph = styled(Text, { displayName: 'Paragraph', fontSize: '4', color: 'muted' });
export const Label = styled(Text, { displayName: 'Label', fontSize: '3', fontWeight: '500' });
export const Mono = styled(Text, { displayName: 'Mono', fontFamily: 'mono', fontSize: '3' });

/** A panel that sits one level above the page. */
export const Surface = styled(View, {
  displayName: 'Surface',
  bg: 'background-strong',
  borderWidth: 1,
  borderColor: 'border-color',
  rounded: '5',
  p: '4',
});
