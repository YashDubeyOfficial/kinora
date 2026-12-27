/**
 * @title Area Chart
 * @category Trends
 * @description A line chart with a gradient that falls to the baseline, for volume over time.
 * @tags skia, gesture, gradient
 * @keep the gradient fading to fully transparent at the baseline
 */
import { LineChart, type LineChartProps } from './line-chart';

export type AreaChartProps = Omit<LineChartProps, 'fill'>;

export function AreaChart(props: AreaChartProps) {
  return <LineChart {...props} fill />;
}
