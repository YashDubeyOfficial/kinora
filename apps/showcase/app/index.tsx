import { ScrollView } from 'react-native';
import { Surface, Text, View } from '@kinora/ui/design';
import { StackedBarChart } from '@kinora/ui/charts/stacked-bar-chart';
import { ScatterChart } from '@kinora/ui/charts/scatter-chart';
import { BubbleChart } from '@kinora/ui/charts/bubble-chart';
import { CandlestickChart } from '@kinora/ui/charts/candlestick-chart';
import { DoughnutChart } from '@kinora/ui/charts/doughnut-chart';
import { PieChart } from '@kinora/ui/charts/pie-chart';
import { PolarAreaChart } from '@kinora/ui/charts/polar-area-chart';
import { ProgressRingChart } from '@kinora/ui/charts/progress-ring-chart';
import { RadialBarChart } from '@kinora/ui/charts/radial-bar-chart';
import { RadarChart } from '@kinora/ui/charts/radar-chart';
import { HeatmapChart } from '@kinora/ui/charts/heatmap-chart';
import { TreemapChart } from '@kinora/ui/charts/treemap-chart';
import { GaugeChart } from '@kinora/ui/charts/gauge-chart';
import { Sparkline } from '@kinora/ui/charts/sparkline';
import { Columns3DChart } from '@kinora/ui/charts/columns-3d-chart';
import { Surface3DChart } from '@kinora/ui/charts/surface-3d-chart';

const rows = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'].map((month, i) => ({
  month, web: [120, 180, 150, 240, 210, 290, 260, 340][i], app: [80, 95, 130, 120, 180, 170, 230, 220][i], tv: [40, 60, 50, 80, 70, 95, 90, 120][i],
}));
const series = [{ key: 'web', label: 'Web' }, { key: 'app', label: 'App' }, { key: 'tv', label: 'TV' }];
const slices = [{ label: 'Design', value: 32 }, { label: 'Code', value: 41 }, { label: 'Review', value: 14 }, { label: 'Meetings', value: 9 }, { label: 'Other', value: 6 }];
const rnd = (s: number) => { const x = Math.sin(s * 99.7) * 43758.5; return x - Math.floor(x); };
const pts = Array.from({ length: 36 }, (_, i) => ({ x: 10 + rnd(i) * 80, y: 20 + rnd(i) * 40 + rnd(i + 50) * 35, group: i % 3 }));
let price = 180;
const candles = Array.from({ length: 40 }, (_, i) => { const open = price; const close = open + (rnd(i + 9) - 0.47) * 9; price = close; return { time: `${(i % 30) + 1}`, open, close, high: Math.max(open, close) + rnd(i + 3) * 4, low: Math.min(open, close) - rnd(i + 7) * 4 }; });
const surface = Array.from({ length: 24 }, (_, r) => Array.from({ length: 24 }, (_, c) => Math.sin(r / 3.4) * Math.cos(c / 4) + Math.exp(-((r - 12) ** 2 + (c - 14) ** 2) / 30) * 2));

export default function Home() {
  const items = {
    stacked: <StackedBarChart data={rows} x="month" series={series} />,
    stackedH: <StackedBarChart data={rows.slice(0, 5)} x="month" series={series} direction="horizontal" />,
    scatter: <ScatterChart data={pts} groups={[{ label: 'A' }, { label: 'B' }, { label: 'C' }]} xLabel="Spend" yLabel="Score" />,
    bubble: <BubbleChart data={pts.slice(0, 9).map((p, i) => ({ ...p, size: 10 + rnd(i) * 90, group: 0 }))} />,
    candle: <CandlestickChart data={candles} />,
    pie: <PieChart data={slices} />,
    doughnut: <DoughnutChart data={slices} />,
    polar: <PolarAreaChart data={slices} />,
    rings: <ProgressRingChart data={[{ label: 'Move', value: 520, goal: 450 }, { label: 'Exercise', value: 22, goal: 30 }, { label: 'Stand', value: 7, goal: 12 }]} />,
    radial: <RadialBarChart data={slices} />,
    radar: <RadarChart data={['Speed', 'Power', 'Range', 'Comfort', 'Price', 'Safety'].map((k, i) => ({ k, a: [80, 60, 75, 90, 50, 85][i], b: [55, 85, 60, 50, 80, 65][i] }))} x="k" series={[{ key: 'a', label: 'Model A' }, { key: 'b', label: 'Model B' }]} />,
    heat: <HeatmapChart rows={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} columns={Array.from({ length: 12 }, (_, i) => `${i + 8}`)} data={Array.from({ length: 5 }, (_, r) => Array.from({ length: 12 }, (_, c) => Math.round(rnd(r * 12 + c) * 90)))} />,
    tree: <TreemapChart data={slices} />,
    gauge: <GaugeChart value={72} label="Battery" />,
    spark: <Sparkline data={[4, 6, 5, 9, 7, 11, 10, 14]} />,
    cols3d: <Columns3DChart data={[[4, 6, 8, 5, 9], [3, 5, 6, 7, 6], [2, 3, 5, 4, 4]]} rows={['North', 'East', 'South']} columns={['Q1', 'Q2', 'Q3', 'Q4', 'Q5']} />,
    surf3d: <Surface3DChart data={surface} />,
  };
  return (
    <ScrollView>
      <View flexDirection="row" flexWrap="wrap" gap="4" p="4" bg="background">
        {Object.entries(items).map(([k, c]) => <Surface key={k} w={330}><Text fontSize="1">{k}</Text>{c}</Surface>)}
      </View>
    </ScrollView>
  );
}
