import { useState, type ReactNode } from 'react';
import { AreaChart } from '@kinora/ui/charts/area-chart';
import { BarChart } from '@kinora/ui/charts/bar-chart';
import { BubbleChart } from '@kinora/ui/charts/bubble-chart';
import { CandlestickChart } from '@kinora/ui/charts/candlestick-chart';
import { ChartContainer } from '@kinora/ui/charts/chart-container';
import { ColumnChart } from '@kinora/ui/charts/column-chart';
import { Columns3DChart } from '@kinora/ui/charts/columns-3d-chart';
import { DoughnutChart } from '@kinora/ui/charts/doughnut-chart';
import { GaugeChart } from '@kinora/ui/charts/gauge-chart';
import { HeatmapChart } from '@kinora/ui/charts/heatmap-chart';
import { LineChart } from '@kinora/ui/charts/line-chart';
import { PieChart } from '@kinora/ui/charts/pie-chart';
import { PolarAreaChart } from '@kinora/ui/charts/polar-area-chart';
import { ProgressRingChart } from '@kinora/ui/charts/progress-ring-chart';
import { RadarChart } from '@kinora/ui/charts/radar-chart';
import { RadialBarChart } from '@kinora/ui/charts/radial-bar-chart';
import { ScatterChart } from '@kinora/ui/charts/scatter-chart';
import { Sparkline } from '@kinora/ui/charts/sparkline';
import { StackedAreaChart } from '@kinora/ui/charts/stacked-area-chart';
import { StackedBarChart } from '@kinora/ui/charts/stacked-bar-chart';
import { Surface3DChart } from '@kinora/ui/charts/surface-3d-chart';
import { TreemapChart } from '@kinora/ui/charts/treemap-chart';
import { bubbles, candles, cloud, platforms, ranked, shares, skills, terrain, trend, week } from './data';
import type { Control, Demo } from './types';

const height = (value: number, min = 160, max = 340): Control => ({ type: 'number', name: 'height', min, max, step: 10, value });
const duration = (value = 900): Control => ({ type: 'number', name: 'duration', min: 200, max: 3000, step: 100, value });
const grid: Control = { type: 'boolean', name: 'showGrid', value: true };
const curve: Control = { type: 'select', name: 'curve', options: ['smooth', 'linear', 'step'], value: 'smooth' };

const card = (title: string, description: string, chart: ReactNode) => (
  <ChartContainer title={title} description={description}>
    {chart}
  </ChartContainer>
);
const usage = (name: string, body: string, data: string) => `import { ${name} } from './kinora/charts/${name.replace(/3D/, '-3d').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}';\n\n${data}\n\n<${name}\n${body}$props\n/>`;
const rowsCode = `const data = [\n  { month: 'Jan', ios: 210, android: 148, web: 92 },\n  { month: 'Feb', ios: 236, android: 171, web: 88 },\n  // one object per month\n];`;
const seriesCode = `  data={data}\n  x="month"\n  series={[\n    { key: 'ios', label: 'iOS' },\n    { key: 'android', label: 'Android' },\n  ]}`;
const sliceCode = `const data = [\n  { label: 'Rent', value: 940 },\n  { label: 'Groceries', value: 612 },\n  { label: 'Travel', value: 488 },\n];`;

function LiveGauge(props: Record<string, any>) {
  const [value, setValue] = useState(64);
  return <GaugeChart {...props} value={value} onChange={setValue} label="Charge" formatValue={(v) => `${v}%`} />;
}

export const charts: Demo[] = [
  {
    slug: 'line-chart',
    shuffle: true,
    controls: [curve, { type: 'boolean', name: 'fill', value: false }, grid, { type: 'boolean', name: 'zero', value: true }, { type: 'number', name: 'strokeWidth', min: 1, max: 6, step: 0.5, value: 2 }, height(240), duration()],
    render: (v, seed) => card('Active users', 'Thousands, by platform', <LineChart data={trend(seed)} x="month" series={platforms} {...v} />),
    usage: usage('LineChart', seriesCode, rowsCode),
  },
  {
    slug: 'area-chart',
    shuffle: true,
    controls: [curve, grid, { type: 'number', name: 'strokeWidth', min: 1, max: 6, step: 0.5, value: 2 }, height(240), duration()],
    render: (v, seed) => card('Visitors', 'Daily average, in thousands', <AreaChart data={trend(seed + 2, 10)} x="month" series={platforms.slice(0, 1)} {...v} />),
    usage: usage('AreaChart', `  data={data}\n  x="month"\n  series={[{ key: 'ios', label: 'iOS' }]}`, rowsCode),
  },
  {
    slug: 'stacked-area-chart',
    shuffle: true,
    controls: [{ type: 'boolean', name: 'percent', value: false }, curve, grid, height(260), duration(1000)],
    render: (v, seed) => card('Active users', 'All platforms, in thousands', <StackedAreaChart data={trend(seed)} x="month" series={platforms} {...v} />),
    usage: usage('StackedAreaChart', seriesCode, rowsCode),
  },
  {
    slug: 'sparkline',
    shuffle: true,
    controls: [height(44, 28, 120), { type: 'number', name: 'strokeWidth', min: 1, max: 5, step: 0.5, value: 2 }],
    render: (v, seed) => (
      <>
        {['Revenue', 'Orders', 'Refunds'].map((title, i) => {
          const data = trend(seed + i * 5, 12, ['a']).map((r) => Number(r.a));
          return (
            <ChartContainer key={title} title={title} value={['$48.2K', '1,284', '37'][i]} delta={[12.4, 8.1, -3.2][i]}>
              <Sparkline data={data} {...v} />
            </ChartContainer>
          );
        })}
      </>
    ),
    usage: usage('Sparkline', '  data={data}', 'const data = [42, 48, 45, 58, 61, 57, 70];'),
  },
  {
    slug: 'column-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'maxBarWidth', min: 6, max: 40, value: 24 }, { type: 'number', name: 'radius', min: 0, max: 12, value: 4 }, grid, { type: 'boolean', name: 'showYAxis', value: true }, height(240), duration()],
    render: (v, seed) => card('Installs', 'Thousands per month', <ColumnChart data={trend(seed + 4, 7)} x="month" series={platforms.slice(0, 2)} {...v} />),
    usage: usage('ColumnChart', seriesCode, rowsCode),
  },
  {
    slug: 'bar-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'barHeight', min: 4, max: 20, value: 12 }, { type: 'number', name: 'rowHeight', min: 38, max: 64, step: 2, value: 44 }, { type: 'boolean', name: 'showTrack', value: true }, duration()],
    render: (v, seed) => card('Where visits start', 'Last 30 days', <BarChart data={ranked(seed)} {...v} />),
    usage: usage('BarChart', '  data={data}', sliceCode),
  },
  {
    slug: 'stacked-bar-chart',
    shuffle: true,
    controls: [{ type: 'select', name: 'direction', options: ['vertical', 'horizontal'], value: 'vertical' }, { type: 'number', name: 'maxBarWidth', min: 8, max: 36, value: 24 }, { type: 'number', name: 'radius', min: 0, max: 12, value: 4 }, height(260), duration(1000)],
    render: (v, seed) => card('Active users', 'All platforms, in thousands', <StackedBarChart data={trend(seed + 1, 7)} x="month" series={platforms} {...v} />),
    usage: usage('StackedBarChart', seriesCode, rowsCode),
  },
  {
    slug: 'scatter-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'radius', min: 3, max: 10, value: 5 }, { type: 'number', name: 'fillOpacity', min: 0.2, max: 1, step: 0.05, value: 1 }, height(280), duration()],
    render: (v, seed) => card('Time in app and spend', 'One dot per session', <ScatterChart data={cloud(seed)} groups={[{ label: 'New' }, { label: 'Weekly' }, { label: 'Daily' }]} xLabel="Minutes" yLabel="Spend" {...v} />),
    usage: usage('ScatterChart', `  data={data}\n  groups={[{ label: 'New' }, { label: 'Weekly' }]}\n  xLabel="Minutes"\n  yLabel="Spend"`, `const data = [\n  { x: 12, y: 34, group: 0 },\n  { x: 48, y: 61, group: 1 },\n];`),
  },
  {
    slug: 'bubble-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'maxRadius', min: 12, max: 48, value: 30 }, { type: 'number', name: 'fillOpacity', min: 0.2, max: 1, step: 0.05, value: 0.78 }, height(300), duration()],
    render: (v, seed) => card('Cities', 'Bubble area is monthly riders', <BubbleChart data={bubbles(seed)} xLabel="Density" yLabel="Satisfaction" sizeLabel="Riders" {...v} />),
    usage: usage('BubbleChart', '  data={data}\n  xLabel="Density"\n  yLabel="Satisfaction"\n  sizeLabel="Riders"', `const data = [\n  { label: 'Lisbon', x: 34, y: 78, size: 1200 },\n  { label: 'Osaka', x: 71, y: 64, size: 2650 },\n];`),
  },
  {
    slug: 'candlestick-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'visible', min: 12, max: 60, value: 28 }, height(280), duration()],
    render: (v, seed) => card('KNR', 'Daily, sample prices', <CandlestickChart key={v.visible} data={candles(seed)} formatValue={(n) => n.toFixed(1)} {...v} />),
    usage: usage('CandlestickChart', '  data={data}', `const data = [\n  { time: 'Jul 1', open: 168, high: 172.4, low: 166.1, close: 171 },\n  { time: 'Jul 2', open: 171, high: 173, low: 169.2, close: 169.8 },\n];`),
  },
  {
    slug: 'pie-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'hole', min: 0, max: 0.9, step: 0.05, value: 0 }, { type: 'number', name: 'corner', min: 0, max: 14, value: 3 }, { type: 'boolean', name: 'showLegend', value: true }, height(240), duration(1000)],
    render: (v, seed) => card('Spending', 'This month', <PieChart data={shares(seed)} formatValue={(n) => `$${Math.round(n).toLocaleString('en-US')}`} {...v} />),
    usage: usage('PieChart', '  data={data}', sliceCode),
  },
  {
    slug: 'doughnut-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'thickness', min: 0.1, max: 0.6, step: 0.05, value: 0.3 }, { type: 'number', name: 'corner', min: 0, max: 14, value: 5 }, height(240), duration(1000)],
    render: (v, seed) => card('Spending', 'This month', <DoughnutChart data={shares(seed)} formatValue={(n) => `$${Math.round(n).toLocaleString('en-US')}`} {...v} />),
    usage: usage('DoughnutChart', '  data={data}', sliceCode),
  },
  {
    slug: 'polar-area-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'rings', min: 2, max: 6, value: 3 }, { type: 'boolean', name: 'showLegend', value: true }, height(260), duration(1100)],
    render: (v, seed) => card('Practice', 'Hours by skill', <PolarAreaChart data={shares(seed, ['Scales', 'Chords', 'Rhythm', 'Ear', 'Theory', 'Songs']).map((s) => ({ ...s, value: Math.round(s.value / 40) }))} {...v} />),
    usage: usage('PolarAreaChart', '  data={data}', sliceCode),
  },
  {
    slug: 'treemap-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'radius', min: 0, max: 16, value: 6 }, { type: 'boolean', name: 'focusable', value: true }, height(300), duration()],
    render: (v, seed) => card('Storage', 'Tap a tile to enlarge it', <TreemapChart data={shares(seed, ['Photos', 'Apps', 'Music', 'Messages', 'Files', 'Mail', 'System'])} formatValue={(n) => `${(n / 40).toFixed(1)} GB`} {...v} />),
    usage: usage('TreemapChart', '  data={data}', sliceCode),
  },
  {
    slug: 'progress-ring-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'thickness', min: 6, max: 26, value: 18 }, { type: 'number', name: 'gap', min: 0, max: 12, value: 4 }, height(230), duration(1400)],
    render: (v, seed) => {
      const [a, b, c] = shares(seed, ['a', 'b', 'c']).map((s) => s.value);
      return card('Today', 'Touch a ring to read it', <ProgressRingChart data={[{ label: 'Move', value: a, goal: 560 }, { label: 'Exercise', value: b, goal: 640 }, { label: 'Stand', value: c, goal: 480 }]} {...v} />);
    },
    usage: usage('ProgressRingChart', '  data={data}', `const data = [\n  { label: 'Move', value: 520, goal: 450 },\n  { label: 'Exercise', value: 22, goal: 30 },\n];`),
  },
  {
    slug: 'gauge-chart',
    controls: [{ type: 'number', name: 'ticks', min: 11, max: 81, step: 10, value: 41 }, height(220)],
    render: (v) => card('Battery', 'Drag the dial', <LiveGauge {...v} />),
    usage: usage('GaugeChart', '  value={value}\n  onChange={setValue}\n  label="Charge"', 'const [value, setValue] = useState(64);'),
  },
  {
    slug: 'radar-chart',
    shuffle: true,
    controls: [{ type: 'select', name: 'grid', options: ['polygon', 'circle'], value: 'polygon' }, height(280), duration(1000)],
    render: (v, seed) => card('Test drive', 'Score out of 100', <RadarChart data={skills(seed)} x="spoke" series={[{ key: 'roadster', label: 'Roadster' }, { key: 'wagon', label: 'Wagon' }]} max={100} {...v} />),
    usage: usage('RadarChart', `  data={data}\n  x="spoke"\n  series={[{ key: 'roadster', label: 'Roadster' }]}`, `const data = [\n  { spoke: 'Speed', roadster: 92 },\n  { spoke: 'Range', roadster: 61 },\n];`),
  },
  {
    slug: 'radial-bar-chart',
    shuffle: true,
    controls: [{ type: 'boolean', name: 'colorful', value: false }, { type: 'number', name: 'gap', min: 2, max: 14, value: 5 }, height(270), duration(1200)],
    render: (v, seed) => card('Reading', 'Pages by genre', <RadialBarChart data={shares(seed, ['Fiction', 'History', 'Science', 'Travel', 'Poetry']).sort((a, b) => b.value - a.value)} {...v} />),
    usage: usage('RadialBarChart', '  data={data}', sliceCode),
  },
  {
    slug: 'heatmap-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'gap', min: 0, max: 8, value: 3 }, { type: 'number', name: 'radius', min: 0, max: 12, value: 4 }, { type: 'boolean', name: 'showScale', value: true }, duration(1100)],
    render: (v, seed) => card('Busy hours', 'Orders by weekday and hour', <HeatmapChart data={week(seed)} rows={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} columns={Array.from({ length: 12 }, (_, i) => String(i + 9))} {...v} />),
    usage: usage('HeatmapChart', `  data={data}\n  rows={['Mon', 'Tue']}\n  columns={['9', '10', '11']}`, 'const data = [\n  [12, 30, 44],\n  [8, 26, 51],\n];'),
  },
  {
    slug: 'columns-3d-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'rotation', min: 0, max: 360, value: 35 }, { type: 'number', name: 'tilt', min: 10, max: 80, value: 32 }, { type: 'number', name: 'fill', min: 0.3, max: 0.95, step: 0.05, value: 0.68 }, height(300)],
    render: (v, seed) => {
      const rows = trend(seed, 5);
      return card('Users by region', 'Thousands per month', <Columns3DChart data={['ios', 'android', 'web'].map((k) => rows.map((r) => Number(r[k])))} rows={['North', 'East', 'South']} columns={rows.map((r) => String(r.month))} {...v} />);
    },
    usage: usage('Columns3DChart', `  data={data}\n  rows={['North', 'East']}\n  columns={['Q1', 'Q2', 'Q3']}`, 'const data = [\n  [40, 62, 81],\n  [28, 51, 66],\n];'),
  },
  {
    slug: 'surface-3d-chart',
    shuffle: true,
    controls: [{ type: 'number', name: 'rotation', min: 0, max: 360, value: 40 }, { type: 'number', name: 'tilt', min: 12, max: 80, value: 38 }, { type: 'number', name: 'relief', min: 0, max: 2, step: 0.1, value: 1 }, { type: 'boolean', name: 'wireframe', value: true }, height(300)],
    render: (v, seed) => card('Elevation', 'Drag to orbit', <Surface3DChart data={terrain(seed)} {...v} />),
    usage: usage('Surface3DChart', '  data={heights}', 'const heights = [\n  [0.1, 0.4, 0.2],\n  [0.5, 0.9, 0.6],\n  [0.2, 0.5, 0.3],\n];'),
  },
  {
    slug: 'chart-container',
    shuffle: true,
    render: (_, seed) => {
      const rows = trend(seed + 6, 7);
      return (
        <ChartContainer title="Revenue" description="Last seven months" value="$284K" delta={8.4} table={[['Month', 'Revenue'], ...rows.map((r) => [r.month, `$${r.ios}K`])]}>
          <AreaChart data={rows} x="month" series={[{ key: 'ios', label: 'Revenue' }]} formatValue={(v) => `$${v}K`} height={200} />
        </ChartContainer>
      );
    },
    usage: `import { ChartContainer } from './kinora/charts/chart-container';\n\n<ChartContainer\n  title="Revenue"\n  value="$284K"\n  delta={8.4}\n  table={[['Month', 'Revenue'], ['Jan', '$210K']]}\n>\n  <AreaChart data={data} x="month" series={series} />\n</ChartContainer>`,
  },
];
