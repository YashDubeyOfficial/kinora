/**
 * @title Chart Container
 * @category Layout
 * @description A card for any chart: title, figure, change, and a switch that shows the same data as a table.
 * @tags layout, accessibility
 * @keep the table view, which gives screen reader users every value
 */
import { useState, type ReactNode } from 'react';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Text, useTheme, View, XStack, YStack } from '../design';

export interface ChartContainerProps {
  title: string;
  description?: string;
  /** Headline figure, already formatted. */
  value?: string;
  /** Change against the last period, in percent. */
  delta?: number;
  /** Rows for the table view. The first row is the header. */
  table?: (string | number)[][];
  footer?: ReactNode;
  children: ReactNode;
}

export function ChartContainer({ title, description, value, delta, table, footer, children }: ChartContainerProps) {
  const theme = useTheme();
  const [showTable, setShowTable] = useState(false);
  const good = (delta ?? 0) >= 0;
  return (
    <YStack bg="background-strong" borderWidth={1} borderColor="border-color" rounded="6" p="4" gap="4">
      <XStack justify="space-between" items="flex-start" gap="3">
        <YStack flex={1} gap="0.5">
          <Text fontSize="4" fontWeight="600">{title}</Text>
          {description ? <Text fontSize="3" color="muted">{description}</Text> : null}
          {value ? (
            <XStack items="baseline" gap="2" mt="1">
              <Text fontFamily="heading" fontSize="8" fontWeight="700">{value}</Text>
              {delta === undefined ? null : (
                <Text fontSize="3" fontWeight="600" style={{ color: good ? theme.good : theme.critical }}>
                  {good ? '▲' : '▼'} {Math.abs(delta)}%
                </Text>
              )}
            </XStack>
          ) : null}
        </YStack>
        {table ? (
          <View px="2.5" py="1.5" rounded="3" bg="background-hover hover:background-press" onPress={() => setShowTable((v) => !v)} accessibilityRole="button">
            <Text fontSize="2" fontWeight="500">{showTable ? 'Chart' : 'Table'}</Text>
          </View>
        ) : null}
      </XStack>
      {showTable && table ? (
        <Animated.View key="table" entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
          {table.map((row, r) => (
            <XStack key={r} py="2" borderBottomWidth={r < table.length - 1 ? 1 : 0} borderBottomColor="border-color">
              {row.map((cell, c) => (
                <Text key={c} flex={1} fontSize="3" text={c === 0 ? 'left' : 'right'} color={r === 0 ? 'muted' : 'color'} fontWeight={r === 0 ? '500' : '400'} fontVariant={['tabular-nums']}>
                  {String(cell)}
                </Text>
              ))}
            </XStack>
          ))}
        </Animated.View>
      ) : (
        children
      )}
      {footer}
    </YStack>
  );
}
