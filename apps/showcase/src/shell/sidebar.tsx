import { usePathname } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput } from 'react-native';
import { Text, useConfig, useTheme, View, XStack, YStack } from '@kinora/ui/design';
import { Icon, type IconName } from '@kinora/ui/components/icon';
import { byCategory, catalog, hrefFor, inSection, sections, type Section } from '../catalog';
import { docs } from '../docs';
import { LinkBox } from './link';
import { Wordmark } from './mark';
import { webStyle } from './web';

const GLYPHS: Record<Section, IconName> = { charts: 'chart', components: 'layers', motion: 'refresh', laboratory: 'flask', templates: 'phone' };

/** Browse everything: guides first, then each section by category. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const theme = useTheme();
  const { fonts } = useConfig();
  const [query, setQuery] = useState('');
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? catalog.filter((i) => `${i.title} ${i.category} ${i.tags.join(' ')}`.toLowerCase().includes(q)) : null;
  }, [query]);

  return (
    <YStack flex={1} bg="background">
      <XStack px="4" h={60} items="center">
        <LinkBox href="/" onNavigate={onNavigate} accessibilityLabel="Kinora home">
          <Wordmark />
        </LinkBox>
      </XStack>
      <XStack mx="3" mb="2" px="2.5" h={36} items="center" gap="2" rounded="3" bg="color-3">
        <Icon name="search" size={15} color="muted" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${catalog.length} items`}
          placeholderTextColor={theme.muted}
          accessibilityLabel="Search components"
          style={[{ flex: 1, height: 36, color: theme.color, fontSize: 13, fontFamily: fonts.body.face?.['400']?.normal ?? fonts.body.family }, webStyle({ outlineStyle: 'none' }) as object]}
        />
      </XStack>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 48 }}>
        {found ? (
          <YStack pt="2">
            {found.map((i) => (
              <Row key={i.slug} href={hrefFor(i)} on={path === hrefFor(i)} onNavigate={onNavigate} note={i.section}>
                {i.title}
              </Row>
            ))}
            {found.length === 0 ? <Text fontSize="3" color="muted" p="2">Nothing matches “{query.trim()}”.</Text> : null}
          </YStack>
        ) : (
          <>
            <Group title="Getting started">
              {docs.map((d) => (
                <Row key={d.slug} href={`/docs/${d.slug}`} on={path === `/docs/${d.slug}`} onNavigate={onNavigate}>
                  {d.title}
                </Row>
              ))}
            </Group>
            {sections.map((s) => {
              const items = inSection(s.id);
              if (items.length === 0) return null;
              return (
                <Group key={s.id} title={s.title} icon={GLYPHS[s.id]} count={items.length} href={`/${s.id}`} on={path === `/${s.id}`} onNavigate={onNavigate}>
                  {byCategory(items).map(([category, list]) => (
                    <YStack key={category} mb="1.5">
                      <Text fontSize="1" color="placeholder-color" px="2.5" pt="1.5" pb="0.5">{category}</Text>
                      {list.map((i) => (
                        <Row key={i.slug} href={hrefFor(i)} on={path === hrefFor(i)} onNavigate={onNavigate}>
                          {i.title}
                        </Row>
                      ))}
                    </YStack>
                  ))}
                </Group>
              );
            })}
          </>
        )}
      </ScrollView>
    </YStack>
  );
}

function Group({ title, icon, count, href, on, onNavigate, children }: { title: string; icon?: IconName; count?: number; href?: string; on?: boolean; onNavigate?: () => void; children: React.ReactNode }) {
  const head = (
    <XStack items="center" gap="2" flex={1}>
      {icon ? <Icon name={icon} size={16} color={on ? 'accent-9' : 'color'} /> : null}
      <Text fontSize="3" fontWeight="600" grow={1}>{title}</Text>
      {count ? <Text fontSize="1" color="muted" fontVariant={['tabular-nums']}>{count}</Text> : null}
    </XStack>
  );
  return (
    <YStack mt="4">
      {href ? (
        <LinkBox href={href} onNavigate={onNavigate} flexDirection="row" h={32} items="center" px="2.5" rounded="2" bg={on ? 'color-3' : 'transparent hover:color-2'}>
          {head}
        </LinkBox>
      ) : (
        <XStack h={32} items="center" px="2.5">{head}</XStack>
      )}
      {children}
    </YStack>
  );
}

function Row({ href, on, note, onNavigate, children }: { href: string; on: boolean; note?: string; onNavigate?: () => void; children: string }) {
  return (
    <LinkBox href={href} onNavigate={onNavigate} flexDirection="row" h={30} items="center" px="2.5" rounded="2" gap="2" bg={on ? 'accent-3' : 'transparent hover:color-2'}>
      <Text fontSize="3" color={on ? 'accent-11' : 'muted'} fontWeight={on ? '600' : '400'} numberOfLines={1} grow={1} shrink={1}>
        {children}
      </Text>
      {note ? <Text fontSize="1" color="placeholder-color">{note}</Text> : null}
    </LinkBox>
  );
}
