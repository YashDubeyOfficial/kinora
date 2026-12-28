/**
 * @title Sales Dashboard
 * @category Work
 * @description One number to watch, how it moved, where it came from and when people buy.
 * @tags analytics, charts
 * @keep one period control that every chart listens to
 */
import { useState } from 'react';
import { DoughnutChart } from '../charts/doughnut-chart';
import { HeatmapChart } from '../charts/heatmap-chart';
import { LineChart } from '../charts/line-chart';
import { Sparkline } from '../charts/sparkline';
import { SegmentedControl } from '../components/segmented-control';
import { Panes } from '../components/panes';
import { Heading, Surface, Text, View, XStack, YStack } from '../design';
import { Odometer } from '../motion/odometer';
import { Scroller } from './shared';

type Period = 'Week' | 'Month' | 'Year';

const LABELS: Record<Period, string[]> = {
  Week: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  Month: ['1', '5', '10', '15', '20', '25', '30'],
  Year: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'],
};
const SHAPE: Record<Period, { now: number[]; before: number[]; change: string }> = {
  Week: { now: [420, 510, 480, 640, 720, 910, 760], before: [390, 430, 470, 520, 600, 700, 650], change: '+18%' },
  Month: { now: [2100, 2600, 2400, 3100, 2900, 3600, 4100], before: [2300, 2200, 2500, 2700, 2800, 3000, 3100], change: '+12%' },
  Year: { now: [9800, 12400, 11900, 15200, 17800, 21400, 24100], before: [9100, 9900, 11200, 12600, 13900, 15800, 17200], change: '+31%' },
};
const HOURS = ['8', '10', '12', '14', '16', '18', '20', '22'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BUSY = DAYS.map((_, d) => HOURS.map((_, h) => Math.round(8 + 46 * Math.exp(-((h - (d > 4 ? 3 : 5)) ** 2) / 4) + ((d * 7 + h * 5) % 9))));

export function SalesDashboard() {
  const [period, setPeriod] = useState<Period>('Week');
  const { now, before, change } = SHAPE[period];
  const total = now.reduce((a, b) => a + b, 0);
  const rows = LABELS[period].map((day, i) => ({ day, now: now[i], before: before[i] }));
  const unit = total / 1000;
  return (
    <Scroller gap={16}>
      <Heading level={2}>Sales</Heading>
      <Panes
        gap={16}
        stackGap={16}
        first={
          <YStack gap="4">
            <SegmentedControl options={['Week', 'Month', 'Year']} value={period} onValueChange={setPeriod} full />
            <Surface gap="3">
              <XStack justify="space-between" items="flex-end">
                <YStack><Text color="muted" fontSize="3">Revenue</Text><Odometer value={total} size={38} format={(v) => `$${Math.round(v).toLocaleString('en-US')}`} /></YStack>
                <Text color="accent-11" fontWeight="600">{`${change} on last ${period.toLowerCase()}`}</Text>
              </XStack>
              <LineChart data={rows} x="day" series={[{ key: 'now', label: `This ${period.toLowerCase()}` }, { key: 'before', label: 'Before' }]} fill height={210} formatValue={(v) => `$${v.toLocaleString('en-US')}`} />
            </Surface>
            <XStack gap="3">
              {([['Orders', Math.round(total / 38), now], ['Visitors', Math.round(total * 1.7), before]] as const).map(([label, value, trend]) => (
                <Surface key={label} flex={1} gap="1">
                  <Text color="muted" fontSize="3">{label}</Text>
                  <Odometer value={value} size={24} />
                  <Sparkline data={[...trend]} height={40} />
                </Surface>
              ))}
            </XStack>
          </YStack>
        }
        second={
          <YStack gap="4">
            <Surface gap="3">
              <Heading level={4}>Where it came from</Heading>
              <DoughnutChart data={[{ label: 'Shop', value: Math.round(unit * 480) }, { label: 'App', value: Math.round(unit * 310) }, { label: 'Market', value: Math.round(unit * 130) }, { label: 'Wholesale', value: Math.round(unit * 80) }]} totalLabel="Total" height={210} />
            </Surface>
            <Surface gap="3">
              <Heading level={4}>When people buy</Heading>
              <HeatmapChart data={BUSY} rows={DAYS} columns={HOURS} />
            </Surface>
          </YStack>
        }
      />
      <View h={4} />
    </Scroller>
  );
}
