/**
 * @title Recipe Card
 * @category Food
 * @description Choose how many are eating and every amount rolls to match. Tick things off as they go in the pot.
 * @tags food, list, stepper
 * @keep the amounts worked out from one serving, so rounding never adds up
 */
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, interpolate, useAnimatedRef, useAnimatedStyle, useDerivedValue, useScrollOffset, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/button';
import { Checkbox } from '../components/checkbox';
import { Icon } from '../components/icon';
import { SegmentedControl } from '../components/segmented-control';
import { Stepper } from '../components/stepper';
import { Panes, useWide } from '../components/panes';
import { Heading, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { Scenery } from '../laboratory/scenery';
import { Odometer } from '../motion/odometer';

export interface Ingredient {
  name: string;
  /** For one serving. */
  amount: number;
  unit: string;
}

export interface RecipeCardProps {
  /** @default 'Harbour stew' */
  title?: string;
  ingredients?: Ingredient[];
  steps?: string[];
  /** @default 4 */
  servings?: number;
}

const INGREDIENTS: Ingredient[] = [
  { name: 'White fish', amount: 150, unit: 'g' },
  { name: 'Potatoes', amount: 2, unit: '' },
  { name: 'Tomatoes', amount: 1.5, unit: '' },
  { name: 'Fish stock', amount: 200, unit: 'ml' },
  { name: 'Olive oil', amount: 0.5, unit: 'tbsp' },
  { name: 'Saffron', amount: 1, unit: 'pinch' },
];
const STEPS = ['Warm the oil and soften the onions until they shine.', 'Add potatoes, tomatoes and saffron. Stir until everything turns gold.', 'Pour in the stock and let it simmer for twenty minutes.', 'Lay the fish on top, cover, and leave it alone for six minutes.', 'Serve with bread. Someone always wants more bread.'];
const nice = (n: number) => (n >= 20 ? String(Math.round(n / 5) * 5) : String(+n.toFixed(1)));

export function RecipeCard({ title = 'Harbour stew', ingredients = INGREDIENTS, steps = STEPS, servings = 4 }: RecipeCardProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [people, setPeople] = useState(servings);
  const [tab, setTab] = useState<'Ingredients' | 'Method'>('Ingredients');
  const [had, setHad] = useState<Record<string, boolean>>({});
  const [step, setStep] = useState(0);
  // On a large screen, a shorter picture leaves room for the list and the method side by side.
  const wide = useWide();
  const top = wide ? 240 : 330;
  const ref = useAnimatedRef<Animated.ScrollView>();
  const y = useScrollOffset(ref);
  // Pulling down stretches the picture, scrolling up slides it away at half speed.
  const picture = useAnimatedStyle(() => ({ transform: [{ translateY: y.value < 0 ? y.value / 2 : y.value * 0.5 }, { scale: interpolate(y.value, [-top, 0], [2, 1], { extrapolateRight: 'clamp' }) }] }));
  // Keeps the clock readable once the page has slid under it.
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [top - 110, top - 60], [0, 1], 'clamp') }));
  const count = ingredients.filter((i) => had[i.name]).length;
  const list = (
    <YStack>
      {ingredients.map((it) => (
        <XStack key={it.name} items="center" justify="space-between" h={56} borderBottomWidth={1} borderBottomColor="border-color">
          <View flex={1} opacity={had[it.name] ? 0.5 : 1}><Checkbox checked={!!had[it.name]} onCheckedChange={(v) => setHad((h) => ({ ...h, [it.name]: v }))} label={it.name} /></View>
          <XStack items="center" gap="1" opacity={had[it.name] ? 0.4 : 1}>
            <Odometer value={it.amount * people} size={18} format={nice} />
            <Text color="muted">{it.unit}</Text>
          </XStack>
        </XStack>
      ))}
      <Text color="muted" fontSize="3" mt="4">{count === ingredients.length ? 'You have everything' : `${count} of ${ingredients.length} ready`}</Text>
    </YStack>
  );
  const method = (
    <YStack gap="4">
      {steps.map((s, i) => (
        <XStack key={s} gap="3" onPress={() => setStep(i)} accessibilityRole="button" accessibilityLabel={`Step ${i + 1}. ${s}`}>
          <Mark n={i + 1} state={i < step ? 'done' : i === step ? 'now' : 'later'} />
          <Text flex={1} fontSize="5" color={i === step ? 'color' : 'muted'} fontWeight={i === step ? '500' : '400'}>{s}</Text>
        </XStack>
      ))}
      <Button full size="lg" onPress={() => setStep((n) => (n >= steps.length ? 0 : n + 1))}>{step >= steps.length ? 'Cook it again' : step === steps.length - 1 ? 'Finish' : 'Next step'}</Button>
    </YStack>
  );
  return (
    <View flex={1} bg="background">
      <Animated.ScrollView ref={ref} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View h={top}><Animated.View style={[StyleSheet.absoluteFill, picture]}><Scenery index={1} /></Animated.View></View>
        <YStack pl={insets.left + 20} pr={insets.right + 20} pt="6" gap="5" mt={-36} bg="background" style={{ borderTopLeftRadius: 34, borderTopRightRadius: 34 }}>
          <YStack gap="2">
            <Heading level={1}>{title}</Heading>
            <XStack gap="5">
              {([['clock', '45 min'], ['bolt', 'Easy'], ['star', '4.8']] as const).map(([icon, label]) => <XStack key={label} items="center" gap="1.5"><Icon name={icon} size={17} color="accent-9" /><Text color="muted">{label}</Text></XStack>)}
            </XStack>
          </YStack>
          <XStack items="center" justify="space-between" p="4" rounded="6" bg="color-2">
            <YStack><Text fontWeight="600">Eating</Text><Text fontSize="3" color="muted">{people === 1 ? 'Just you' : `${people} people`}</Text></YStack>
            <Stepper value={people} onValueChange={setPeople} min={1} max={12} label="People eating" />
          </XStack>
          {wide ? (
            <Panes first={list} second={method} />
          ) : (
            <>
              <SegmentedControl options={['Ingredients', 'Method'] as const} value={tab} onValueChange={setTab} full />
              <Animated.View key={tab} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(120)}>
                {tab === 'Ingredients' ? list : method}
              </Animated.View>
            </>
          )}
        </YStack>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: theme.background }, bar]} />
    </View>
  );
}

function Mark({ n, state }: { n: number; state: 'done' | 'now' | 'later' }) {
  const theme = useTheme();
  const size = useDerivedValue(() => withSpring(state === 'now' ? 1.14 : 1, spring('bouncy')));
  const style = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  return (
    <Animated.View style={[{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: state === 'now' ? theme['accent-9'] : theme[state === 'done' ? 'accent-4' : 'color-3'] }, style]}>
      {state === 'done' ? <Icon name="check" size={16} color="accent-11" strokeWidth={2.6} /> : <Text fontWeight="600" color={state === 'now' ? 'on-accent' : 'muted'}>{n}</Text>}
    </Animated.View>
  );
}
