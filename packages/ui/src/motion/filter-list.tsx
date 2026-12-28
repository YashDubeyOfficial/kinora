/**
 * @title Filter List
 * @category Lists
 * @description Switch from all to missed and the rows that go fold away while the rest close the gap.
 * @tags layout, filter, list
 * @keep the gap closing as the rows leave, not after
 */
import { useState } from 'react';
import Animated, { FadeInUp, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { Avatar } from '../components/avatar';
import { SegmentedControl } from '../components/segmented-control';
import { Text, View, XStack, YStack } from '../design';

export interface FilterListProps {
  /** @default eight calls */
  calls?: { id: number; name: string; when: string; missed?: boolean }[];
}

const CALLS = [['Noor Aziz', '09:12'], ['Leo Marsh', '08:47', 1], ['Ines Ford', 'Yesterday'], ['Omar Bell', 'Yesterday', 1], ['Tess Lund', 'Friday'], ['Ravi Stone', 'Friday', 1], ['Maya Cole', 'Thursday'], ['Finn Doyle', 'Monday', 1]].map(([name, when, missed], id) => ({ id, name: String(name), when: String(when), missed: !!missed }));

export function FilterList({ calls = CALLS }: FilterListProps) {
  const [show, setShow] = useState<'all' | 'missed'>('all');
  const rows = show === 'all' ? calls : calls.filter((c) => c.missed);
  return (
    <YStack gap="4" h={520}>
      <SegmentedControl full value={show} onValueChange={setShow} options={[{ value: 'all', label: 'All' }, { value: 'missed', label: 'Missed' }]} />
      <View>
        {rows.map((call, i) => (
          <Animated.View key={call.id} layout={LinearTransition.springify().damping(19).stiffness(190).delay(i * 16)} entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(160)}>
            <XStack gap="3" items="center" py="2">
              <Avatar name={call.name} />
              <Text flex={1} fontWeight="600" fontSize="5" color={call.missed ? 'critical' : 'color'}>{call.name}</Text>
              <Text color="muted">{call.when}</Text>
            </XStack>
          </Animated.View>
        ))}
      </View>
    </YStack>
  );
}
