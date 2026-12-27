import { useLocalSearchParams } from 'expo-router';
import { findItem } from '@/catalog';
import { DetailPage } from '@/shell/detail';
import { Missing } from '@/shell/missing';

export default function Item() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const item = findItem(slug);
  return item ? <DetailPage key={item.slug} item={item} /> : <Missing />;
}
