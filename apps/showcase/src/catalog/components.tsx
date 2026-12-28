import { useState, type ReactNode } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Accordion } from '@kinora/ui/components/accordion';
import { Alert } from '@kinora/ui/components/alert';
import { Avatar, AvatarGroup } from '@kinora/ui/components/avatar';
import { Badge } from '@kinora/ui/components/badge';
import { BottomSheet } from '@kinora/ui/components/bottom-sheet';
import { Button } from '@kinora/ui/components/button';
import { Checkbox } from '@kinora/ui/components/checkbox';
import { ChipGroup } from '@kinora/ui/components/chip-group';
import { Dialog } from '@kinora/ui/components/dialog';
import { Icon, iconNames } from '@kinora/ui/components/icon';
import { Input } from '@kinora/ui/components/input';
import { OtpInput } from '@kinora/ui/components/otp-input';
import { Panes } from '@kinora/ui/components/panes';
import { ProgressBar } from '@kinora/ui/components/progress-bar';
import { RadioGroup } from '@kinora/ui/components/radio-group';
import { Rating } from '@kinora/ui/components/rating';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { Select } from '@kinora/ui/components/select';
import { Skeleton } from '@kinora/ui/components/skeleton';
import { Slider } from '@kinora/ui/components/slider';
import { Spinner } from '@kinora/ui/components/spinner';
import { Stepper } from '@kinora/ui/components/stepper';
import { SwipeRow } from '@kinora/ui/components/swipe-row';
import { Switch } from '@kinora/ui/components/switch';
import { Tabs } from '@kinora/ui/components/tabs';
import { ToastProvider, useToast } from '@kinora/ui/components/toast';
import { Heading, Paragraph, Surface, Text, XStack, YStack } from '@kinora/ui/design';
import type { Control, Demo } from './types';

const flag = (name: string, value = false): Control => ({ type: 'boolean', name, value });
const choice = (name: string, options: readonly string[], value = options[0]): Control => ({ type: 'select', name, options, value });
const range = (name: string, min: number, max: number, value: number, step = 1): Control => ({ type: 'number', name, min, max, step, value });

/** Keeps one value, so a preview can be used and not only looked at. */
function Live<T>({ start, children }: { start: T; children: (value: T, set: (next: T) => void) => ReactNode }) {
  const [value, set] = useState(start);
  return <>{children(value, set)}</>;
}
const use = (name: string, file: string, jsx: string, before = '') => `import { ${name} } from './kinora/components/${file}';\n\n${before ? `${before}\n\n` : ''}${jsx}`;
const themes = ['none', 'blue', 'green', 'amber', 'red', 'violet', 'pink'];
const themed = ({ theme, ...rest }: Record<string, any>): any => (theme === 'none' ? rest : { ...rest, theme });

function ToastDemo() {
  const toast = useToast();
  return (
    <YStack flex={1} justify="center" items="center" gap="3">
      <Button look="soft" onPress={() => toast({ title: 'Invoice sent', message: 'Maya will get it in a minute.', tone: 'good' })}>Send invoice</Button>
      <Button look="outline" onPress={() => toast({ title: 'Could not reach the server', message: 'Check the connection and try again.', tone: 'critical' })}>Lose connection</Button>
      <Button look="ghost" onPress={() => toast({ title: 'Standup starts in 5 minutes' })}>Remind me</Button>
    </YStack>
  );
}

function NoteDemo() {
  const [note, setNote] = useState('');
  return <Input label="Note" value={note} onChangeText={setNote} />;
}

function OtpDemo() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'right'>('idle');
  return (
    <YStack gap="4" items="center">
      <Heading level={3}>Enter the code</Heading>
      <Paragraph fontSize="3" text="center">Try 246810. Anything else is wrong.</Paragraph>
      <OtpInput
        value={code}
        status={status}
        onChangeText={(next) => {
          setCode(next);
          setStatus('idle');
        }}
        onComplete={(next) => setStatus(next === '246810' ? 'right' : 'wrong')}
      />
      <XStack gap="2">
        <Button size="sm" look="soft" onPress={() => { setCode('246810'); setStatus('right'); }}>Fill the right code</Button>
        <Button size="sm" look="ghost" onPress={() => { setCode(''); setStatus('idle'); }}>Clear</Button>
      </XStack>
    </YStack>
  );
}

const MAIL = [
  { id: 1, from: 'Priya Nair', text: 'The new tiles arrived. Kitchen on Friday?' },
  { id: 2, from: 'Tom Okafor', text: 'Slides are ready for a second look.' },
  { id: 3, from: 'Library', text: 'Two books are due back on Tuesday.' },
  { id: 4, from: 'Ana Sousa', text: 'Photos from the lake are up.' },
];
function SwipeDemo() {
  const [mail, setMail] = useState(MAIL);
  const drop = (id: number) => setTimeout(() => setMail((m) => m.filter((x) => x.id !== id)), 160);
  return (
    <YStack gap="3">
      <YStack rounded="5" overflow="hidden" borderWidth={1} borderColor="border-color">
        {mail.map((m, i) => (
          <RNView key={m.id}>
            <SwipeRow actions={[{ label: 'Pin', icon: 'pin', color: 'chart-3', onPress: () => {} }, { label: 'Archive', icon: 'bag', color: 'accent-9', onPress: () => drop(m.id) }]}>
              <XStack gap="3" items="center" px="4" h={68} borderTopWidth={i === 0 ? 0 : 1} borderTopColor="border-color">
                <Avatar name={m.from} size={38} />
                <YStack flex={1}>
                  <Text fontWeight="600">{m.from}</Text>
                  <Text fontSize="3" color="muted" numberOfLines={1}>{m.text}</Text>
                </YStack>
              </XStack>
            </SwipeRow>
          </RNView>
        ))}
      </YStack>
      {mail.length < MAIL.length ? <XStack justify="center"><Button size="sm" look="ghost" onPress={() => setMail(MAIL)}>Bring them back</Button></XStack> : null}
    </YStack>
  );
}

const people = [{ name: 'Maya Chen', status: 'online' as const }, { name: 'Tom Okafor' }, { name: 'Ana Sousa' }, { name: 'Jun Park' }, { name: 'Priya Nair' }, { name: 'Leo Marsh' }, { name: 'Ines Vidal' }];

export const components: Demo[] = [
  {
    slug: 'button',
    controls: [choice('look', ['solid', 'soft', 'outline', 'ghost']), choice('size', ['sm', 'md', 'lg'], 'md'), choice('theme', themes), flag('round'), flag('full'), flag('loading'), flag('disabled')],
    render: (v) => (
      <YStack gap="4" items="center" py="4">
        <Button {...themed(v)}>Save changes</Button>
        <Button {...themed(v)} icon="heart">Add to list</Button>
        <Button {...themed(v)} iconAfter="arrow-right">Continue</Button>
        <LoadingButton {...themed(v)} />
      </YStack>
    ),
    usage: use('Button', 'button', `<Button\n  icon="heart"\n  onPress={save}$props\n>\n  Add to list\n</Button>`),
  },
  {
    slug: 'icon',
    controls: [range('size', 14, 40, 24), range('strokeWidth', 1, 3, 1.8, 0.1)],
    render: (v) => (
      <XStack flexWrap="wrap" justify="center" gap="4">
        {iconNames.map((name) => <Icon key={name} name={name} size={v.size} strokeWidth={v.strokeWidth} />)}
      </XStack>
    ),
    usage: use('Icon', 'icon', `<Icon\n  name="heart"$props\n/>`),
  },
  {
    slug: 'panes',
    controls: [range('gap', 8, 48, 24), range('stackGap', 8, 48, 20), range('minWidth', 300, 900, 600, 10)],
    render: (v) => (
      <Panes
        {...v}
        first={
          <Surface gap="2">
            <Icon name="fold" color="accent-9" />
            <Heading level={4}>First pane</Heading>
            <Text color="muted">Choose Foldable above the preview. This pane takes the left half.</Text>
          </Surface>
        }
        second={
          <Surface gap="3">
            <Heading level={4}>Second pane</Heading>
            <Text color="muted">Type something, then close the screen. It is still here.</Text>
            <NoteDemo />
          </Surface>
        }
      />
    ),
    usage: use('Panes', 'panes', `<Panes\n  first={<Inbox />}\n  second={<Message />}$props\n/>`),
  },
  {
    slug: 'badge',
    controls: [choice('look', ['soft', 'solid', 'outline']), choice('theme', ['accent', ...themes.slice(1)]), flag('dot', true)],
    render: (v) => (
      <Live start={3}>
        {(count, set) => (
          <YStack gap="5" items="center">
            <XStack gap="2"><Badge {...v}>Shipped</Badge><Badge {...v}>In review</Badge><Badge {...v}>Draft</Badge></XStack>
            <XStack gap="3" items="center">
              <Button size="sm" look="soft" onPress={() => set(Math.max(0, count - 1))}>Read one</Button>
              <Badge {...v} dot={false} count={count} />
              <Button size="sm" look="soft" onPress={() => set(count + 1)}>Get one</Button>
            </XStack>
          </YStack>
        )}
      </Live>
    ),
    usage: use('Badge', 'badge', `<Badge$props\n>\n  Shipped\n</Badge>\n<Badge count={unread} />`),
  },
  {
    slug: 'avatar',
    controls: [range('size', 28, 72, 46)],
    render: (v) => (
      <YStack gap="7" items="center">
        <XStack gap="3" items="center">
          <Avatar name="Maya Chen" status="online" {...v} />
          <Avatar name="Tom Okafor" status="away" {...v} />
          <Avatar name="Ana Sousa" status="offline" {...v} />
          <Avatar name="Jun Park" {...v} />
        </XStack>
        <AvatarGroup people={people} size={Math.min(48, v.size)} />
        <Paragraph fontSize="3">Press the group to fan it out.</Paragraph>
      </YStack>
    ),
    usage: use('Avatar, AvatarGroup', 'avatar', `<Avatar\n  name="Maya Chen"\n  status="online"$props\n/>\n<AvatarGroup people={people} />`),
  },
  {
    slug: 'switch',
    controls: [range('size', 22, 44, 30), flag('disabled')],
    render: (v) => (
      <Surface gap="4">
        {['Wi-Fi', 'Night shift', 'Haptics'].map((label, i) => (
          <Live key={label} start={i !== 1}>
            {(on, set) => (
              <XStack justify="space-between" items="center"><Text>{label}</Text><Switch label={label} value={on} onValueChange={set} {...v} /></XStack>
            )}
          </Live>
        ))}
      </Surface>
    ),
    usage: use('Switch', 'switch', `<Switch\n  value={on}\n  onValueChange={setOn}$props\n/>`, 'const [on, setOn] = useState(true);'),
  },
  {
    slug: 'checkbox',
    controls: [range('size', 18, 36, 24), flag('disabled')],
    render: (v) => (
      <Surface gap="4">
        {['Water the plants', 'Book the ferry', 'Return the drill'].map((label, i) => (
          <Live key={label} start={i === 0}>{(on, set) => <Checkbox label={label} checked={on} onCheckedChange={set} {...v} />}</Live>
        ))}
      </Surface>
    ),
    usage: use('Checkbox', 'checkbox', `<Checkbox\n  label="Water the plants"\n  checked={done}\n  onCheckedChange={setDone}$props\n/>`),
  },
  {
    slug: 'radio-group',
    render: () => (
      <Live start="standard">
        {(value, set) => (
          <RadioGroup
            label="Delivery"
            value={value}
            onValueChange={set}
            options={[
              { value: 'standard', label: 'Standard', description: 'Thursday, free' },
              { value: 'express', label: 'Express', description: 'Tomorrow, $9' },
              { value: 'pickup', label: 'Pick up', description: 'Today after 4 PM' },
            ]}
          />
        )}
      </Live>
    ),
    usage: use('RadioGroup', 'radio-group', `<RadioGroup\n  value={speed}\n  onValueChange={setSpeed}\n  options={[\n    { value: 'standard', label: 'Standard' },\n    { value: 'express', label: 'Express' },\n  ]}\n/>`),
  },
  {
    slug: 'segmented-control',
    controls: [choice('size', ['sm', 'md'], 'md'), flag('full')],
    render: (v) => (
      <YStack gap="5" items="center">
        <Live start="Week">{(value, set) => <SegmentedControl options={['Day', 'Week', 'Month', 'Year']} value={value} onValueChange={set} {...v} />}</Live>
        <Live start="grid">
          {(value, set) => <SegmentedControl value={value} onValueChange={set} options={[{ value: 'grid', label: 'Grid', icon: 'grid' }, { value: 'list', label: 'List', icon: 'menu' }]} {...v} />}
        </Live>
      </YStack>
    ),
    usage: use('SegmentedControl', 'segmented-control', `<SegmentedControl\n  options={['Day', 'Week', 'Month']}\n  value={range}\n  onValueChange={setRange}$props\n/>`),
  },
  {
    slug: 'slider',
    controls: [range('thickness', 4, 20, 8), range('step', 1, 25, 1), flag('showBubble', true)],
    render: (v) => (
      <Surface gap="6" pt="8">
        {['Brightness', 'Volume'].map((label, i) => (
          <Live key={label} start={[64, 30][i]}>
            {(value, set) => (
              <YStack gap="2">
                <XStack justify="space-between"><Text fontWeight="500">{label}</Text><Text color="muted" fontVariant={['tabular-nums']}>{value}</Text></XStack>
                <Slider label={label} value={value} onValueChange={set} {...v} />
              </YStack>
            )}
          </Live>
        ))}
      </Surface>
    ),
    usage: use('Slider', 'slider', `<Slider\n  value={volume}\n  onValueChange={setVolume}$props\n/>`),
  },
  {
    slug: 'stepper',
    controls: [range('step', 1, 10, 1), range('max', 5, 200, 99)],
    render: (v) => (
      <Surface gap="4">
        {['Adults', 'Children'].map((label, i) => (
          <Live key={label} start={2 - i}>{(value, set) => <XStack justify="space-between" items="center"><Text fontWeight="500">{label}</Text><Stepper label={label} value={value} onValueChange={set} {...v} /></XStack>}</Live>
        ))}
      </Surface>
    ),
    usage: use('Stepper', 'stepper', `<Stepper\n  value={guests}\n  onValueChange={setGuests}$props\n/>`),
  },
  {
    slug: 'rating',
    controls: [choice('step', ['1', '0.5'], '1'), range('size', 24, 52, 38), range('count', 3, 7, 5)],
    render: (v) => (
      <Live start={3}>
        {(value, set) => (
          <YStack gap="3" items="center">
            <Rating value={value} onValueChange={set} size={v.size} count={v.count} step={Number(v.step)} />
            <Text color="muted" fontVariant={['tabular-nums']}>{`${value} of ${v.count}`}</Text>
          </YStack>
        )}
      </Live>
    ),
    usage: use('Rating', 'rating', `<Rating\n  value={stars}\n  onValueChange={setStars}$props\n/>`),
  },
  {
    slug: 'chip-group',
    controls: [flag('single')],
    render: (v) => <Live start={['Quiet', 'Outdoor seats']}>{(value, set) => <ChipGroup options={['Quiet', 'Open late', 'Outdoor seats', 'Good coffee', 'Dogs welcome', 'Wi-Fi', 'Power outlets']} value={value} onValueChange={set} {...v} />}</Live>,
    usage: use('ChipGroup', 'chip-group', `<ChipGroup\n  options={['Quiet', 'Open late', 'Wi-Fi']}\n  value={filters}\n  onValueChange={setFilters}$props\n/>`),
  },
  {
    slug: 'input',
    controls: [flag('disabled')],
    render: (v) => (
      <YStack gap="4">
        <Live start="">{(value, set) => <Input label="Name" icon="user" value={value} onChangeText={set} help="As it appears on your ticket" {...v} />}</Live>
        <Live start="maya@">{(value, set) => <Input label="Email" icon="mail" value={value} onChangeText={set} keyboardType="email-address" autoCapitalize="none" error={/.+@.+\..+/.test(value) || !value ? undefined : 'Add the part after the @, like example.com'} {...v} />}</Live>
        <Live start="hunter2">{(value, set) => <Input label="Password" icon="lock" secure value={value} onChangeText={set} {...v} />}</Live>
      </YStack>
    ),
    usage: use('Input', 'input', `<Input\n  label="Email"\n  icon="mail"\n  value={email}\n  onChangeText={setEmail}\n  error={problem}$props\n/>`),
  },
  { slug: 'otp-input', render: () => <OtpDemo />, usage: use('OtpInput', 'otp-input', `<OtpInput\n  value={code}\n  onChangeText={setCode}\n  onComplete={check}\n  status={status}\n/>`) },
  {
    slug: 'select',
    frame: 'fill',
    render: () => (
      <YStack flex={1} px="5" style={{ paddingTop: 130 }}>
        <Live start={null as string | null}>
          {(value, set) => <Select label="Room" value={value} onValueChange={set} placeholder="Choose a room" options={['Greenhouse', 'Library', 'Workshop', 'Roof', 'Cellar'].map((label) => ({ value: label, label }))} />}
        </Live>
      </YStack>
    ),
    usage: use('Select', 'select', `<Select\n  value={room}\n  onValueChange={setRoom}\n  options={[\n    { value: 'library', label: 'Library' },\n    { value: 'roof', label: 'Roof' },\n  ]}\n/>`),
  },
  {
    slug: 'tabs',
    render: () => (
      <Surface>
        <Tabs
          items={[
            { key: 'about', label: 'About', content: <Paragraph>A two-room cabin at the end of the lake road. The stove heats both rooms and there is a canoe under the porch.</Paragraph> },
            { key: 'rooms', label: 'Rooms', content: <Paragraph>One double bed, two bunks, and a sofa that folds out. Sheets and towels are in the hall cupboard.</Paragraph> },
            { key: 'getting-there', label: 'Getting there', content: <Paragraph>The bus stops at the mill, 900 metres away. If you drive, the last bend is steep in winter.</Paragraph> },
          ]}
        />
      </Surface>
    ),
    usage: use('Tabs', 'tabs', `<Tabs\n  items={[\n    { key: 'about', label: 'About', content: <About /> },\n    { key: 'rooms', label: 'Rooms', content: <Rooms /> },\n  ]}\n/>`),
  },
  {
    slug: 'accordion',
    controls: [flag('multiple')],
    render: (v) => (
      <Surface py="1">
        <Accordion
          initial={['a']}
          items={[
            { key: 'a', title: 'Can I change my booking?', content: <Paragraph>Yes, up to a day before. Open the trip and choose Change dates.</Paragraph> },
            { key: 'b', title: 'What about pets?', content: <Paragraph>Dogs are welcome in the garden rooms. There is a small cleaning fee, and we leave out a bowl and a blanket.</Paragraph> },
            { key: 'c', title: 'When is breakfast?', content: <Paragraph>From 7 to 10 on weekdays and until 11 on Sunday.</Paragraph> },
          ]}
          {...v}
        />
      </Surface>
    ),
    usage: use('Accordion', 'accordion', `<Accordion\n  items={[\n    { key: 'pets', title: 'What about pets?', content: <Pets /> },\n  ]}$props\n/>`),
  },
  { slug: 'swipe-row', render: () => <SwipeDemo />, usage: use('SwipeRow', 'swipe-row', `<SwipeRow\n  actions={[\n    { label: 'Pin', icon: 'pin', color: 'chart-3', onPress: pin },\n    { label: 'Archive', icon: 'bag', color: 'accent-9', onPress: archive },\n  ]}\n>\n  <MailRow />\n</SwipeRow>`) },
  {
    slug: 'dialog',
    frame: 'fill',
    render: () => (
      <Live start={true}>
        {(open, set) => (
          <YStack flex={1} items="center" justify="center">
            <Button look="soft" onPress={() => set(true)}>Delete the album</Button>
            <Dialog open={open} onClose={() => set(false)} title="Delete “Lisbon”?" description="All 48 photos in this album go with it. You cannot undo this.">
              <XStack gap="2" justify="flex-end">
                <Button look="ghost" onPress={() => set(false)}>Keep it</Button>
                <Button theme="red" onPress={() => set(false)}>Delete album</Button>
              </XStack>
            </Dialog>
          </YStack>
        )}
      </Live>
    ),
    usage: use('Dialog', 'dialog', `<Dialog\n  open={open}\n  onClose={() => setOpen(false)}\n  title="Delete this album?"\n  description="You cannot undo this."\n>\n  <Button theme="red" onPress={remove}>Delete album</Button>\n</Dialog>`),
  },
  {
    slug: 'bottom-sheet',
    frame: 'fill',
    render: () => (
      <Live start={true}>
        {(open, set) => (
          <YStack flex={1} items="center" justify="center">
            <Button look="soft" onPress={() => set(true)}>Show the route</Button>
            <BottomSheet open={open} onClose={() => set(false)}>
              <Heading level={3} mt="2">Harbour loop</Heading>
              <Paragraph mt="1">6.2 km, mostly flat. Pull up for the stops.</Paragraph>
              {['Fish market', 'Old lighthouse', 'Rope factory', 'Swimming steps', 'Ferry pier'].map((s, i) => (
                <XStack key={s} h={56} items="center" gap="3" borderTopWidth={1} borderTopColor="border-color" mt={i === 0 ? '4' : '0'}>
                  <Icon name="pin" color="accent-9" />
                  <Text grow={1}>{s}</Text>
                  <Text color="muted" fontSize="3">{`${(1.2 * (i + 1)).toFixed(1)} km`}</Text>
                </XStack>
              ))}
            </BottomSheet>
          </YStack>
        )}
      </Live>
    ),
    usage: use('BottomSheet', 'bottom-sheet', `<BottomSheet\n  open={open}\n  onClose={() => setOpen(false)}\n  stops={[0.45, 0.9]}\n>\n  <Stops />\n</BottomSheet>`),
  },
  {
    slug: 'toast',
    frame: 'fill',
    render: () => <RNView style={StyleSheet.absoluteFill}><ToastProvider><ToastDemo /></ToastProvider></RNView>,
    usage: `import { ToastProvider, useToast } from './kinora/components/toast';\n\n// Once, around your screens\n<ToastProvider>\n  <App />\n</ToastProvider>\n\n// Anywhere below\nconst toast = useToast();\ntoast({ title: 'Invoice sent', tone: 'good' });`,
  },
  {
    slug: 'alert',
    controls: [flag('dismissible', true)],
    render: (v) => (
      <YStack gap="3">
        <Alert title="A new version is ready" {...v} action="Restart now">It takes a few seconds.</Alert>
        <Alert tone="good" title="Payment received" {...v} />
        <Alert tone="warning" title="Your card ends this month" {...v}>Add a new one to keep the plan.</Alert>
        <Alert tone="critical" title="Backup did not finish" {...v} action="Try again">There was no space left.</Alert>
      </YStack>
    ),
    usage: use('Alert', 'alert', `<Alert\n  tone="warning"\n  title="Your card ends this month"$props\n>\n  Add a new one to keep the plan.\n</Alert>`),
  },
  {
    slug: 'progress-bar',
    controls: [range('value', 0, 100, 62), range('thickness', 4, 24, 8), flag('showValue', true)],
    render: (v) => (
      <Surface gap="6">
        <ProgressBar label="Uploading 24 photos" {...v} />
        <ProgressBar label="Looking for devices" thickness={v.thickness} />
      </Surface>
    ),
    usage: use('ProgressBar', 'progress-bar', `<ProgressBar\n  label="Uploading 24 photos"\n  value={62}$props\n/>\n<ProgressBar label="Looking for devices" />`),
  },
  {
    slug: 'spinner',
    controls: [range('size', 16, 72, 40), range('strokeWidth', 1, 8, 3, 0.5)],
    render: (v) => <XStack justify="center" py="6"><Spinner {...v} /></XStack>,
    usage: use('Spinner', 'spinner', `<Spinner$props\n/>`),
  },
  {
    slug: 'skeleton',
    controls: [flag('loading', true), range('radius', 0, 20, 8)],
    render: (v) => (
      <Surface gap="4">
        {[0, 1, 2].map((i) => (
          <XStack key={i} gap="3" items="center">
            <Skeleton loading={v.loading} width={44} height={44} radius={22}><Avatar name={people[i].name} /></Skeleton>
            <YStack flex={1} gap="2">
              <Skeleton loading={v.loading} width="55%" height={14} radius={v.radius}><Text fontWeight="600">{people[i].name}</Text></Skeleton>
              <Skeleton loading={v.loading} height={12} radius={v.radius}><Text fontSize="3" color="muted">{MAIL[i].text}</Text></Skeleton>
            </YStack>
          </XStack>
        ))}
      </Surface>
    ),
    usage: use('Skeleton', 'skeleton', `<Skeleton\n  loading={loading}\n  height={14}$props\n>\n  <Text>{person.name}</Text>\n</Skeleton>`),
  },
];

function LoadingButton(props: Record<string, any>) {
  const [busy, setBusy] = useState(false);
  return (
    <Button {...props} loading={busy || props.loading} onPress={() => { setBusy(true); setTimeout(() => setBusy(false), 1800); }}>Press to load</Button>
  );
}
