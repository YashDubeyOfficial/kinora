/** Small landscapes made of plain views, so the experiments need no image files. */
import { StyleSheet, View } from 'react-native';
import { mix, useSeriesColors } from '../design';

export function Scenery({ index, night = false }: { index: number; night?: boolean }) {
  const series = useSeriesColors();
  const shade = (color: string, dark: number) => (night ? mix(color, '#0b1030', dark) : color);
  const main = series[index % series.length];
  const other = series[(index + 2) % series.length];
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: shade(mix(main, '#ffffff', 0.62), 0.86) }]}>
      <View style={{ position: 'absolute', width: '34%', aspectRatio: 1, borderRadius: 999, top: '16%', left: index % 2 ? '14%' : '54%', backgroundColor: night ? '#f4eccd' : mix(main, '#ffffff', 0.12) }} />
      <View style={{ position: 'absolute', width: '130%', height: '90%', borderRadius: 999, top: '56%', left: index % 2 ? '-55%' : '20%', backgroundColor: shade(mix(other, '#ffffff', 0.2), 0.66) }} />
      <View style={{ position: 'absolute', width: '150%', height: '90%', borderRadius: 999, top: '70%', left: index % 2 ? '5%' : '-60%', backgroundColor: shade(mix(other, '#000000', 0.22), 0.6) }} />
    </View>
  );
}
