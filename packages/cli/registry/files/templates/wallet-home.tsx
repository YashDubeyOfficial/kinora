/**
 * @title Wallet Home
 * @category Money
 * @description Balance, cards you can tilt, spending by week and the latest payments.
 * @tags finance, cards, chart
 * @keep the balance rolling when you hide and show it
 */
import { useState } from 'react';
import { ColumnChart } from '../charts/column-chart';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/avatar';
import { Icon, type IconName } from '../components/icon';
import { PressScale } from '../components/shared';
import { Panes, useWide } from '../components/panes';
import { Heading, Surface, Text, useScreen, useSeriesColors, View, XStack, YStack } from '../design';
import { Odometer } from '../motion/odometer';
import { TiltCard, TiltLayer } from '../motion/tilt-card';
import { Scroller } from './shared';

export interface Payment {
  name: string;
  note: string;
  amount: number;
  icon: IconName;
}

export interface WalletHomeProps {
  /** @default 'Mira' */
  name?: string;
  /** @default 8420.55 */
  balance?: number;
  payments?: Payment[];
  onAction?: (action: 'send' | 'request' | 'scan' | 'more') => void;
}

const PAYMENTS: Payment[] = [
  { name: 'Corner Bakery', note: 'Today, 08:12', amount: -7.4, icon: 'bag' },
  { name: 'Teo Lind', note: 'Dinner, split', amount: 31, icon: 'user' },
  { name: 'City Rail', note: 'Yesterday', amount: -42.6, icon: 'pin' },
  { name: 'Studio Nord', note: 'Invoice 118', amount: 1250, icon: 'mail' },
];
const WEEK = [['Mon', 42], ['Tue', 18], ['Wed', 66], ['Thu', 31], ['Fri', 88], ['Sat', 104], ['Sun', 26]].map(([day, spent]) => ({ day, spent }));
const ACTIONS = [['send', 'Send', 'send'], ['request', 'Request', 'arrow-down'], ['scan', 'Scan', 'camera'], ['more', 'More', 'grid']] as const;

export function WalletHome({ name = 'Mira', balance = 8420.55, payments = PAYMENTS, onAction }: WalletHomeProps) {
  const colors = useSeriesColors();
  const [hidden, setHidden] = useState(false);
  const insets = useSafeAreaInsets();
  const { width } = useScreen();
  // Half of a small tablet is narrower than the card.
  const card = useWide() ? Math.min(326, width / 2 - insets.left - 28) : 326;
  return (
    <Scroller>
      <XStack items="center" justify="space-between">
        <XStack items="center" gap="3"><Avatar name={name} size={40} /><Text fontWeight="600">{`Hello, ${name}`}</Text></XStack>
        <PressScale accessibilityRole="button" accessibilityLabel="Notifications"><View w={40} h={40} rounded="full" bg="color-3" items="center" justify="center"><Icon name="bell" size={20} /></View></PressScale>
      </XStack>
      <Panes
        first={
          <YStack gap="5">
            <YStack gap="1">
              <XStack items="center" gap="2" onPress={() => setHidden(!hidden)} accessibilityRole="button" accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}>
                <Text color="muted">Balance</Text>
                <Icon name={hidden ? 'lock' : 'eye'} size={16} color="muted" />
              </XStack>
              <Odometer value={hidden ? 0 : balance} size={46} format={(v) => (hidden ? '$ 0.00' : `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)} />
            </YStack>
            <XStack justify="space-between">
              {ACTIONS.map(([key, label, icon]) => (
                <PressScale key={key} to={0.9} onPress={() => onAction?.(key)} accessibilityRole="button" accessibilityLabel={label} style={{ alignItems: 'center', gap: 6 }}>
                  <View w={60} h={60} rounded="full" bg={key === 'send' ? 'accent-9' : 'color-3'} items="center" justify="center"><Icon name={icon} color={key === 'send' ? 'on-accent' : 'color'} /></View>
                  <Text fontSize="3">{label}</Text>
                </PressScale>
              ))}
            </XStack>
            <View items="center">
              <TiltCard width={card} height={200}>
                <View flex={1} rounded="7" bg="accent-9" p="5" justify="space-between" overflow="hidden">
                  <View position="absolute" right={-50} top={-70} w={220} h={220} rounded="full" bg={colors[2]} opacity={0.9} />
                  <View position="absolute" right={50} bottom={-120} w={220} h={220} rounded="full" bg={colors[1]} opacity={0.85} />
                  <TiltLayer depth={24}><Text fontFamily="heading" fontSize="6" fontWeight="700" color="on-accent">Everyday</Text></TiltLayer>
                  <TiltLayer depth={36}>
                    <Text fontFamily="mono" color="on-accent" letterSpacing={2}>•••• 4021</Text>
                    <Text fontSize="3" color="on-accent" opacity={0.85}>Valid until 09/29</Text>
                  </TiltLayer>
                </View>
              </TiltCard>
            </View>
          </YStack>
        }
        second={
          <YStack gap="5">
            <Surface gap="3">
              <XStack justify="space-between" items="center"><Heading level={4}>This week</Heading><Text color="muted" fontSize="3">$375 spent</Text></XStack>
              <ColumnChart data={WEEK} x="day" series={[{ key: 'spent', label: 'Spent' }]} height={170} showYAxis={false} formatValue={(v) => `$${v}`} />
            </Surface>
            <YStack gap="3">
              <Heading level={4}>Latest</Heading>
              {payments.map((p) => (
                <XStack key={p.name} items="center" gap="3">
                  <View w={44} h={44} rounded="4" bg="color-3" items="center" justify="center"><Icon name={p.icon} size={20} /></View>
                  <YStack flex={1}><Text fontWeight="600">{p.name}</Text><Text fontSize="3" color="muted">{p.note}</Text></YStack>
                  <Text fontWeight="600" fontVariant={['tabular-nums']} color={p.amount > 0 ? 'accent-11' : 'color'}>{`${p.amount > 0 ? '+' : '-'}$${Math.abs(p.amount).toFixed(2)}`}</Text>
                </XStack>
              ))}
            </YStack>
          </YStack>
        }
      />
    </Scroller>
  );
}
