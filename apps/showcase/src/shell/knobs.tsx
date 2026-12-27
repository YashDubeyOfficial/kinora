import { Text, XStack, YStack } from '@kinora/ui/design';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { Slider } from '@kinora/ui/components/slider';
import { Switch } from '@kinora/ui/components/switch';
import type { Control, Values } from '../catalog';

export const defaultsOf = (controls: Control[] = []): Values => Object.fromEntries(controls.map((c) => [c.name, c.value]));

/** The knobs that differ from their defaults, written as JSX props. */
export function changedProps(controls: Control[] = [], values: Values): string {
  return controls
    .filter((c) => values[c.name] !== c.value)
    .map((c) => {
      const v = values[c.name];
      return `\n  ${c.name}${typeof v === 'string' ? `="${v}"` : v === true ? '' : `={${v}}`}`;
    })
    .join('');
}

/** Live controls for a component's own props. */
export function Knobs({ controls, values, onChange }: { controls: Control[]; values: Values; onChange: (name: string, value: unknown) => void }) {
  return (
    <YStack borderWidth={1} borderColor="border-color" rounded="4" overflow="hidden">
      {controls.map((c, i) => (
        <XStack key={c.name} items="center" gap="4" px="4" minH={52} borderTopWidth={i === 0 ? 0 : 1} borderTopColor="border-color">
          <Text fontFamily="mono" fontSize="3" w={128} numberOfLines={1}>
            {c.label ?? c.name}
          </Text>
          <XStack flex={1} justify="flex-end" items="center" gap="3">
            {c.type === 'boolean' ? <Switch size={26} value={values[c.name]} onValueChange={(v) => onChange(c.name, v)} label={c.name} /> : null}
            {c.type === 'select' ? <SegmentedControl size="sm" options={c.options} value={values[c.name]} onValueChange={(v) => onChange(c.name, v)} /> : null}
            {c.type === 'number' ? (
              <>
                <XStack flex={1} maxW={260}>
                  <Slider min={c.min} max={c.max} step={c.step ?? 1} value={values[c.name]} onValueChange={(v) => onChange(c.name, v)} thickness={5} showBubble={false} label={c.name} />
                </XStack>
                <Text fontFamily="mono" fontSize="3" color="muted" w={44} text="right">
                  {values[c.name]}
                </Text>
              </>
            ) : null}
          </XStack>
        </XStack>
      ))}
    </YStack>
  );
}
