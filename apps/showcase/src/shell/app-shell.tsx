import { usePathname } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInLeft, SlideOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, useMedia, useTheme, View, XStack, YStack } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { sections } from '../catalog';
import { brand } from '../lib/brand';
import { LinkBox } from './link';
import { Wordmark } from './mark';
import { Sidebar } from './sidebar';
import { SchemeToggle } from './theme-bar';
import { isWeb } from './web';

export function AppShell({ children }: { children: ReactNode }) {
  const { gtMd } = useMedia();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  if (path.startsWith('/preview')) return <>{children}</>;
  // The landing page has the window to itself. Everywhere else the sidebar stays.
  const landing = path === '/';

  return (
    <XStack flex={1} bg="background" pt={insets.top} pl={insets.left} pr={insets.right}>
      <YStack flex={1}>
        <XStack h={NAV} px={gtMd && !landing ? '5' : '4 gtMd:6'} items="center" justify="space-between" w="100%" maxW={landing ? 1200 : undefined} self="center">
          {gtMd ? (
            <TopLinks path={path} />
          ) : (
            <XStack items="center" gap="3">
              <View w={34} h={34} items="center" justify="center" rounded="full" bg="transparent press:color-3" onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Open menu">
                <Icon name="menu" />
              </View>
              <LinkBox href="/" accessibilityLabel="Kinora home">
                <Wordmark />
              </LinkBox>
            </XStack>
          )}
          <XStack items="center" gap="2">
            <SchemeToggle />
            {gtMd ? (
              <LinkBox href={brand.repo} external flexDirection="row" items="center" gap="1.5" h={34} px="2.5" rounded="full" bg="transparent hover:color-3">
                <Text fontSize="3" fontWeight="500">GitHub</Text>
                <Icon name="external" size={14} color="muted" />
              </LinkBox>
            ) : null}
          </XStack>
        </XStack>
        <XStack flex={1} borderTopWidth={landing ? 0 : 1} borderTopColor="border-color">
          {gtMd && !landing ? (
            <View w={252} borderRightWidth={1} borderRightColor="border-color">
              <Sidebar />
            </View>
          ) : null}
          <View flex={1}>{children}</View>
        </XStack>
      </YStack>
      {open && !gtMd ? (
        <>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.4)', zIndex: 10 }]}>
            <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} accessibilityLabel="Close menu" />
          </Animated.View>
          <Animated.View entering={SlideInLeft.duration(260)} exiting={SlideOutLeft.duration(200)} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 292 + insets.left, paddingLeft: insets.left, zIndex: 11, backgroundColor: theme.background, paddingTop: insets.top }}>
            <Sidebar branded onNavigate={() => setOpen(false)} />
          </Animated.View>
        </>
      ) : null}
    </XStack>
  );
}

/** Height of the bar at the top. */
const NAV = 56;

/** The same six places on every page, with the one you are in marked. */
function TopLinks({ path }: { path: string }) {
  return (
    <XStack items="center" gap="6">
      <LinkBox href="/" accessibilityLabel="Kinora home"><Wordmark /></LinkBox>
      <XStack items="center" gap="1">
        {[...sections.map((s) => [s.title, `/${s.id}`]), ['Docs', '/docs']].map(([title, href]) => {
          const on = path === href || path.startsWith(`${href}/`);
          return (
            <LinkBox key={href} href={href} h={34} px="3" justify="center" rounded="full" bg={on ? 'color-3' : 'transparent hover:color-3'} {...(on && isWeb ? { 'aria-current': path === href ? 'page' : 'true' } : null)}>
              <Text fontSize="4" fontWeight={on ? '600' : '500'} color={on || path === '/' ? 'color' : 'muted'}>{title}</Text>
            </LinkBox>
          );
        })}
      </XStack>
    </XStack>
  );
}

/** Scrolling page body with the site's margins. */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View px="4 gtMd:8" pt="6 gtMd:8" pb="10" w="100%" maxW={wide ? 1320 : 860} self={wide ? 'center' : 'flex-start'}>
        {children}
      </View>
    </ScrollView>
  );
}
