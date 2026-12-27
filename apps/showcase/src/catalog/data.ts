/** Sample data for the previews. Seeded, so every visit starts the same way. */

export function random(seed: number) {
  let s = (seed + 1) * 7919;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xfffffff) / 0x10000000;
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function trend(seed: number, count = 8, keys = ['ios', 'android', 'web']) {
  const next = random(seed);
  const state = keys.map((_, k) => 210 - k * 62 + next() * 40);
  return MONTHS.slice(0, count).map((month) => {
    const row: Record<string, string | number> = { month };
    keys.forEach((key, k) => {
      state[k] = Math.max(18, state[k] + (next() - 0.38) * 70);
      row[key] = Math.round(state[k]);
    });
    return row;
  });
}

export const platforms = [
  { key: 'ios', label: 'iOS' },
  { key: 'android', label: 'Android' },
  { key: 'web', label: 'Web' },
];

export function shares(seed: number, labels = ['Rent', 'Groceries', 'Travel', 'Dining', 'Other']) {
  const next = random(seed + 40);
  return labels.map((label, i) => ({ label, value: Math.round((labels.length - i) * 150 + next() * 320) }));
}

export function ranked(seed: number) {
  return shares(seed, ['Search', 'Direct', 'Newsletter', 'Social', 'Referral', 'Ads']).sort((a, b) => b.value - a.value);
}

export function cloud(seed: number, count = 42) {
  const next = random(seed + 7);
  return Array.from({ length: count }, (_, i) => {
    const group = i % 3;
    const x = 8 + next() * 84;
    return { x: Math.round(x), y: Math.round(18 + x * (0.3 + group * 0.14) + (next() - 0.5) * 30 + group * 6), group, label: `Session ${i + 1}` };
  });
}

export function bubbles(seed: number) {
  const next = random(seed + 3);
  return ['Lisbon', 'Osaka', 'Nairobi', 'Lima', 'Oslo', 'Pune', 'Austin', 'Cairo'].map((label) => ({ label, x: Math.round(12 + next() * 76), y: Math.round(20 + next() * 70), size: Math.round(200 + next() * 2600) }));
}

export function candles(seed: number, count = 60) {
  const next = random(seed + 21);
  let price = 168;
  return Array.from({ length: count }, (_, i) => {
    const open = price;
    const close = open + (next() - 0.47) * 7;
    price = close;
    return { time: `${MONTHS[(6 + Math.floor(i / 30)) % 12]} ${(i % 30) + 1}`, open, close, high: Math.max(open, close) + next() * 3, low: Math.min(open, close) - next() * 3 };
  });
}

export function week(seed: number) {
  const next = random(seed + 12);
  return Array.from({ length: 7 }, (_, r) => Array.from({ length: 12 }, (_, c) => Math.round(Math.max(0, Math.sin((c / 11) * Math.PI) * 70 * (r > 4 ? 0.45 : 1) + (next() - 0.4) * 46))));
}

export function terrain(seed: number, n = 24) {
  const next = random(seed + 5);
  const hills = Array.from({ length: 5 }, () => ({ x: next() * n, y: next() * n, h: 0.5 + next(), w: 12 + next() * 34 }));
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => hills.reduce((sum, k) => sum + k.h * Math.exp(-((r - k.y) ** 2 + (c - k.x) ** 2) / k.w), 0)));
}

export function skills(seed: number) {
  const next = random(seed + 31);
  return ['Speed', 'Range', 'Comfort', 'Safety', 'Price', 'Style'].map((spoke) => ({ spoke, roadster: Math.round(40 + next() * 58), wagon: Math.round(40 + next() * 58) }));
}
