import registry from '../generated/registry.json';
import { charts } from './charts';
import { components } from './components';
import { laboratory } from './laboratory';
import { motion } from './motion';
import { templates } from './templates';
import type { Demo, RegistryItem, Section } from './types';

export type { Control, Demo, RegistryItem, Section, Values } from './types';

export const sections: { id: Section; title: string; blurb: string }[] = [
  { id: 'charts', title: 'Charts', blurb: 'Every mark answers a finger, and new data morphs into place.' },
  { id: 'components', title: 'Components', blurb: 'The parts every screen needs, with springs where your thumb lands.' },
  { id: 'motion', title: 'Motion', blurb: 'Carousels, cards and type that turn in three dimensions.' },
  { id: 'laboratory', title: 'Laboratory', blurb: 'Shaders, physics and other experiments, all in one phone.' },
  { id: 'templates', title: 'Templates', blurb: 'Whole screens put together from everything above.' },
];

export interface CatalogItem extends RegistryItem {
  demo: Demo;
}

const demos: Demo[] = [...charts, ...components, ...motion, ...laboratory, ...templates];
const bySlug = new Map((registry as RegistryItem[]).map((r) => [r.slug, r]));

/** Every item that has both source and a preview, in display order. */
export const catalog: CatalogItem[] = demos.flatMap((demo) => {
  const item = bySlug.get(demo.slug);
  return item ? [{ ...item, demo }] : [];
});

export const findItem = (slug: string | undefined) => catalog.find((i) => i.slug === slug);
export const inSection = (section: Section) => catalog.filter((i) => i.section === section);
export const hrefFor = (item: CatalogItem) => `/${item.section}/${item.slug}` as const;

/** Items grouped by category, both in the order they first appear. */
export function byCategory(items: CatalogItem[]): [string, CatalogItem[]][] {
  const groups = new Map<string, CatalogItem[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  return [...groups];
}
