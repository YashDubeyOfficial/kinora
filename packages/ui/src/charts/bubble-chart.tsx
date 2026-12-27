/**
 * @title Bubble Chart
 * @category Relationships
 * @description A scatter chart whose dots carry a third measure in their area. Bubbles inflate with a slight overshoot.
 * @tags skia, gesture, spring
 * @keep area (not radius) scaling with the value, and the surface ring where bubbles overlap
 */
import { ScatterChart, type ScatterChartProps, type ScatterPoint } from './scatter-chart';

export interface BubbleChartProps extends Omit<ScatterChartProps, 'data' | 'radius'> {
  /** Points with a `size`. */
  data: (ScatterPoint & { size: number })[];
  /** Radius of the largest bubble. @default 30 */
  maxRadius?: number;
}

export function BubbleChart({ maxRadius = 30, fillOpacity = 0.78, height = 300, ...props }: BubbleChartProps) {
  return <ScatterChart {...props} height={height} radius={maxRadius} fillOpacity={fillOpacity} />;
}
