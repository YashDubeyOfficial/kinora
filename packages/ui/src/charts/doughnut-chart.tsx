/**
 * @title Doughnut Chart
 * @category Parts of a whole
 * @description A ring of parts with the total in the middle. The number in the hole follows the slice you touch.
 * @tags skia, gesture, spring
 * @keep the center readout switching between the total and the touched slice
 */
import type { ReactNode } from 'react';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { Text, View } from '../design';
import { formatCompact, type Slice } from './core';
import { PieChart, type PieChartProps } from './pie-chart';

export interface DoughnutChartProps extends Omit<PieChartProps, 'hole' | 'center' | 'showReadout'> {
  /** Ring thickness as a share of the radius. @default 0.3 */
  thickness?: number;
  /** Label under the total. @default 'Total' */
  totalLabel?: string;
  /** Replaces the default readout in the hole. */
  center?: (active: Slice | undefined, total: number) => ReactNode;
}

export function DoughnutChart({ thickness = 0.3, totalLabel = 'Total', formatValue = formatCompact, center, corner = 5, ...props }: DoughnutChartProps) {
  return (
    <PieChart
      {...props}
      corner={corner}
      formatValue={formatValue}
      hole={1 - thickness}
      showReadout={false}
      center={
        center ??
        ((active, total) => (
          <Animated.View key={active?.label ?? 'total'} entering={FadeInDown.duration(220)} exiting={FadeOutUp.duration(140)} style={{ position: 'absolute' }}>
            <View items="center">
              <Text fontFamily="heading" fontSize="8" fontWeight="700">{formatValue(active?.value ?? total)}</Text>
              <Text fontSize="2" color="muted">
                {active ? `${active.label} · ${Math.round((active.value / total) * 100)}%` : totalLabel}
              </Text>
            </View>
          </Animated.View>
        ))
      }
    />
  );
}
