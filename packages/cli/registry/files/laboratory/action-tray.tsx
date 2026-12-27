/**
 * @title Action Tray
 * @category Interface
 * @description One card that changes size as it moves between steps, instead of stacking sheet on sheet.
 * @tags sheet, layout, flow
 * @keep measuring each step, then animating the height between them
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { Heading, Paragraph, spring, Text, useTheme, View, XStack, YStack } from '../design';

type Step = 'menu' | 'key' | 'remove';

export function ActionTray() {
  const theme = useTheme();
  const [step, setStep] = useState<Step | null>('menu');
  const [heights, setHeights] = useState<Partial<Record<Step, number>>>({});
  const target = step ? (heights[step] ?? 0) : 0;
  const height = useDerivedValue(() => (target > 0 ? withSpring(target, spring('snappy')) : 0), [target]);
  const box = useAnimatedStyle(() => (height.value > 0 ? { height: height.value } : {}));
  const row = (icon: IconName, label: string, to: Step, danger = false) => (
    <PressScale onPress={() => setStep(to)} accessibilityRole="button" accessibilityLabel={label}>
      <XStack h={54} px="4" rounded="5" items="center" gap="3" bg={danger ? theme['color-3'] : 'color-3'}>
        <Icon name={icon} color={danger ? 'critical' : 'color'} />
        <Text fontWeight="600" color={danger ? 'critical' : 'color'}>{label}</Text>
      </XStack>
    </PressScale>
  );
  const views: Record<Step, ReactNode> = {
    menu: (
      <YStack gap="2">
        {row('lock', 'View private key', 'key')}
        {row('copy', 'View recovery phrase', 'key')}
        {row('trash', 'Remove wallet', 'remove', true)}
      </YStack>
    ),
    key: (
      <YStack gap="3">
        <Paragraph>Your key unlocks everything in this wallet. Keep these in mind before you look at it.</Paragraph>
        {([['lock', 'Store it somewhere only you can open'], ['eye', 'Never show it to anyone, support included'], ['alert', 'If you lose it, nobody can recover it']] as const).map(([icon, text]) => (
          <XStack key={text} gap="3" items="center">
            <Icon name={icon} color="muted" />
            <Text flex={1} fontSize="4">{text}</Text>
          </XStack>
        ))}
        <XStack gap="2" pt="2">
          <View flex={1}><Button look="soft" round full onPress={() => setStep('menu')}>Back</Button></View>
          <View flex={1}><Button round full icon="eye" onPress={() => setStep('menu')}>Reveal</Button></View>
        </XStack>
      </YStack>
    ),
    remove: (
      <YStack gap="4">
        <Paragraph>The wallet leaves this phone. You can bring it back with your recovery phrase.</Paragraph>
        <XStack gap="2">
          <View flex={1}><Button look="soft" round full onPress={() => setStep('menu')}>Keep it</Button></View>
          <View flex={1}><Button round full theme="red" onPress={() => setStep(null)}>Remove</Button></View>
        </XStack>
      </YStack>
    ),
  };
  const titles: Record<Step, string> = { menu: 'Options', key: 'Private key', remove: 'Are you sure?' };
  return (
    <View flex={1} bg="background" items="center" justify="center" overflow="hidden">
      <Button round size="lg" onPress={() => setStep('menu')}>Open tray</Button>
      {step ? (
        <>
          <Animated.View entering={FadeIn} exiting={FadeOut} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.35)' }]}>
            <View flex={1} accessibilityLabel="Close" onPress={() => setStep(null)} />
          </Animated.View>
          <Animated.View entering={SlideInDown.springify().damping(22).stiffness(220)} exiting={SlideOutDown.duration(220)} style={{ position: 'absolute', left: 14, right: 14, bottom: 34, borderRadius: 34, backgroundColor: theme['background-strong'], overflow: 'hidden' }}>
            <XStack px="5" pt="5" pb="3" items="center" justify="space-between">
              <Heading level={4}>{titles[step]}</Heading>
              <View w={32} h={32} rounded="full" bg="color-3" items="center" justify="center" onPress={() => setStep(null)} accessibilityRole="button" accessibilityLabel="Close"><Icon name="close" size={16} color="muted" /></View>
            </XStack>
            <Animated.View style={[{ overflow: 'hidden' }, box]}>
              <Animated.View key={step} entering={FadeIn.duration(220).delay(60)} style={{ paddingHorizontal: 20, paddingBottom: 20 }} onLayout={(e) => { const h = e.nativeEvent.layout.height; setHeights((all) => (all[step] === h ? all : { ...all, [step]: h })); }}>
                {views[step]}
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}
