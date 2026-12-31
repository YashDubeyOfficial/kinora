import { usePathname } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { View as RNView, ScrollView, TextInput } from 'react-native';
import { Text, useConfig, useTheme, View, XStack, YStack } from '@kinora/ui/design';
import { Icon, type IconName } from '@kinora/ui/components/icon';
import { byCategory, catalog, hrefFor, inSection, sections, type CatalogItem, type Section } from '../catalog';
import { docs } from '../docs';
import { LinkBox } from './link';
import { Wordmark } from './mark';
import { isWeb, webStyle } from './web';

const GLYPHS: Record<Section, IconName> = { charts: 'chart', components: 'layers', motion: 'refresh', laboratory: 'flask', templates: 'phone' };
const GUIDES = 'docs';
/** Past this many items, a section's categories open and close too. */
const LONG = 40;

const groupKey = (item: CatalogItem) => `${item.section}/${item.category}`;

type OpenState = Record<string, boolean>;
const KEY = 'kinora:sidebar';

function restore(): OpenState {
  if (!isWeb) return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as OpenState;
  } catch {
    return {};
  }
}

// Kept outside the component, because the small-screen menu unmounts each time it closes.
let remembered: OpenState | undefined;

function remember(next: OpenState) {
  remembered = next;
  if (!isWeb) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private windows may refuse storage. The sidebar still works until reload.
  }
}

/** The groups that hold the current page. */
function groupsFor(path: string): string[] {
  const [section, slug] = path.split('/').filter(Boolean);
  if (!section) return [GUIDES];
  const item = slug ? catalog.find((i) => i.section === section && i.slug === slug) : undefined;
  return item ? [section, groupKey(item)] : [section];
}

const withOpen = (state: OpenState, keys: string[]) => (keys.every((k) => state[k]) ? state : { ...state, ...Object.fromEntries(keys.map((k) => [k, true])) });

/** Browse everything. The section you are in opens by itself, and the others stay as you left them. */
export function Sidebar({ branded, onNavigate }: { branded?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const theme = useTheme();
  const { fonts } = useConfig();
  const [query, setQuery] = useState('');
  const search = useRef<React.ComponentRef<typeof TextInput>>(null);
  // Command or Control with K, or a slash, starts a search from anywhere on the page.
  useEffect(() => {
    if (!isWeb) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (!((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing))) return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [open, setOpen] = useState<OpenState>(() => withOpen((remembered ??= restore()), groupsFor(path)));
  const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));

  useLayoutEffect(() => setOpen((o) => withOpen(o, groupsFor(path))), [path]);
  useEffect(() => remember(open), [open]);

  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const frame = useRef<React.ComponentRef<typeof RNView>>(null);
  const current = useRef<React.ComponentRef<typeof RNView>>(null);
  const offset = useRef(0);
  // Bring the current row into view, and leave the list alone when it is already there.
  useEffect(() => {
    const timer = setTimeout(() => {
      current.current?.measureInWindow((_x, y, _w, h) =>
        frame.current?.measureInWindow((_fx, top, _fw, height) => {
          if (y >= top && y + h <= top + height) return;
          scroller.current?.scrollTo({ y: Math.max(0, offset.current + y - top - (height - h) / 2), animated: false });
        }),
      );
    }, 80);
    return () => clearTimeout(timer);
  }, [path]);

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? catalog.filter((i) => `${i.title} ${i.category} ${i.tags.join(' ')}`.toLowerCase().includes(q)) : null;
  }, [query]);

  const rows = (items: CatalogItem[], inset?: boolean) =>
    items.map((i) => {
      const on = path === hrefFor(i);
      return (
        <Row key={i.slug} ref={on ? current : undefined} href={hrefFor(i)} on={on} inset={inset} onNavigate={onNavigate}>
          {i.title}
        </Row>
      );
    });

  return (
    <YStack flex={1} bg="background">
      {branded ? (
        <XStack px="4" h={60} items="center">
          <LinkBox href="/" onNavigate={onNavigate} accessibilityLabel="Kinora home">
            <Wordmark />
          </LinkBox>
        </XStack>
      ) : null}
      <XStack mx="3" mt={branded ? undefined : '3'} mb="3" px="2.5" h={36} items="center" gap="2" rounded="3" bg="color-3">
        <Icon name="search" size={15} color="muted" />
        <TextInput
          ref={search}
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${catalog.length} items`}
          placeholderTextColor={theme.muted}
          accessibilityLabel="Search components"
          style={[{ flex: 1, minWidth: 0, height: 36, color: theme.color, fontSize: 13, fontFamily: fonts.body.face?.['400']?.normal ?? fonts.body.family }, webStyle({ outlineStyle: 'none' }) as object]}
        />
        {query ? (
          <View w={24} h={24} items="center" justify="center" rounded="2" bg="transparent hover:color-4" onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
            <Icon name="close" size={13} color="muted" />
          </View>
        ) : isWeb && !branded ? (
          <Text fontSize="2" color="muted">/</Text>
        ) : null}
      </XStack>
      <RNView ref={frame} collapsable={false} style={{ flex: 1 }}>
        <ScrollView
          ref={scroller}
          onScroll={(e) => (offset.current = e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 48, gap: 2 }}
        >
          {found ? (
            <>
              {sections.map((s) => {
                const items = found.filter((i) => i.section === s.id);
                return items.length ? (
                  <YStack key={s.id} mb="2">
                    <Label>{s.title}</Label>
                    {rows(items)}
                  </YStack>
                ) : null;
              })}
              {found.length === 0 ? <Text fontSize="3" color="muted" p="2">Nothing matches “{query.trim()}”.</Text> : null}
            </>
          ) : (
            <>
              <Group title="Getting started" icon="info" count={docs.length} open={!!open[GUIDES]} onToggle={() => toggle(GUIDES)}>
                {docs.map((d) => {
                  const on = path === `/docs/${d.slug}`;
                  return (
                    <Row key={d.slug} ref={on ? current : undefined} href={`/docs/${d.slug}`} on={on} onNavigate={onNavigate}>
                      {d.title}
                    </Row>
                  );
                })}
              </Group>
              {sections.map((s) => {
                const items = inSection(s.id);
                if (items.length === 0) return null;
                return (
                  <Group key={s.id} title={s.title} icon={GLYPHS[s.id]} count={items.length} href={`/${s.id}`} on={path === `/${s.id}`} open={!!open[s.id]} onToggle={() => toggle(s.id)} onNavigate={onNavigate}>
                    {s.id === 'templates'
                      ? rows(items)
                      : byCategory(items).map(([category, list]) => {
                          const key = groupKey(list[0]);
                          return items.length > LONG ? (
                            <YStack key={key}>
                              <Fold title={category} count={list.length} open={!!open[key]} onToggle={() => toggle(key)} />
                              {open[key] ? <YStack mb="2">{rows(list, true)}</YStack> : null}
                            </YStack>
                          ) : (
                            <YStack key={key} mb="2">
                              <Label>{category}</Label>
                              {rows(list)}
                            </YStack>
                          );
                        })}
                  </Group>
                );
              })}
            </>
          )}
        </ScrollView>
      </RNView>
    </YStack>
  );
}

// Everything under a section lines up with the section's title, past its icon.
const INSET = 34;

function Chevron({ open }: { open: boolean }) {
  return (
    <View transition="quick" style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
      <Icon name="chevron-right" size={14} color="muted" />
    </View>
  );
}

function Count({ children }: { children: number }) {
  return <Text fontSize="1" color="muted" fontVariant={['tabular-nums']}>{children}</Text>;
}

function Label({ children }: { children: string }) {
  return <Text fontSize="1" fontWeight="500" color="muted" pl={INSET} pt="2" pb="1">{children}</Text>;
}

interface GroupProps {
  title: string;
  icon: IconName;
  count: number;
  /** The section's own page. Without one, the whole heading opens and closes the group. */
  href?: string;
  on?: boolean;
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  children: ReactNode;
}

function Group({ title, icon, count, href, on = false, open, onToggle, onNavigate, children }: GroupProps) {
  const head = (
    <>
      <Icon name={icon} size={16} color={on ? 'accent-11' : 'color'} />
      <Text fontSize="3" fontWeight="600" color={on ? 'accent-11' : 'color'} grow={1}>{title}</Text>
      <Count>{count}</Count>
    </>
  );
  const box = { flexDirection: 'row', h: 34, items: 'center', gap: '2', pl: '2.5', pr: 34, rounded: '3' } as const;
  return (
    <YStack>
      {href ? (
        <View>
          {/* On its own page, the heading opens and closes the section instead. */}
          <LinkBox href={href} onNavigate={on ? onToggle : onNavigate} {...box} bg={on ? 'accent-3' : 'transparent hover:color-2'}>
            {head}
          </LinkBox>
          <View position="absolute" r={4} t={4} w={26} h={26} items="center" justify="center" rounded="2" bg="transparent hover:color-4" onPress={onToggle} accessibilityRole="button" accessibilityLabel={`${open ? 'Close' : 'Open'} ${title}`} aria-expanded={open}>
            <Chevron open={open} />
          </View>
        </View>
      ) : (
        <View {...box} bg="transparent hover:color-2" onPress={onToggle} accessibilityRole="button" accessibilityLabel={title} aria-expanded={open}>
          {head}
          <View position="absolute" r={10}>
            <Chevron open={open} />
          </View>
        </View>
      )}
      {open ? <YStack pt="0.5" pb="2">{children}</YStack> : null}
    </YStack>
  );
}

function Fold({ title, count, open, onToggle }: { title: string; count: number; open: boolean; onToggle: () => void }) {
  return (
    <View flexDirection="row" h={30} items="center" gap="2" pl={INSET} pr={34} rounded="2" bg="transparent hover:color-2" onPress={onToggle} accessibilityRole="button" accessibilityLabel={title} aria-expanded={open}>
      <Text fontSize="3" fontWeight="500" grow={1}>{title}</Text>
      <Count>{count}</Count>
      <View position="absolute" r={10}>
        <Chevron open={open} />
      </View>
    </View>
  );
}

interface RowProps {
  ref?: Ref<React.ComponentRef<typeof RNView>>;
  href: string;
  on: boolean;
  inset?: boolean;
  onNavigate?: () => void;
  children: string;
}

function Row({ ref, href, on, inset, onNavigate, children }: RowProps) {
  return (
    <RNView ref={ref} collapsable={false}>
      <LinkBox href={href} onNavigate={onNavigate} flexDirection="row" h={30} items="center" pl={inset ? INSET + 12 : INSET} pr="2.5" rounded="2" bg={on ? 'accent-3' : 'transparent hover:color-2'} {...(on && isWeb ? { 'aria-current': 'page' } : null)}>
        <Text fontSize="3" color={on ? 'accent-11' : 'muted'} fontWeight={on ? '600' : '400'} numberOfLines={1} grow={1} shrink={1}>
          {children}
        </Text>
      </LinkBox>
    </RNView>
  );
}
