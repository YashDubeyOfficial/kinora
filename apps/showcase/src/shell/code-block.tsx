import { memo, useMemo, useState } from 'react';
import { ScrollView, Text as RNText, View as RNView } from 'react-native';
import { Text, useTheme, useConfig, View, XStack } from '@kinora/ui/design';
import { CopyButton } from './copy-button';
import { webStyle } from './web';

type Kind = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'tag' | 'call';

const TOKENS = new RegExp(
  [
    /(\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*|(?:^|(?<=\n))#[^\n]*)/, // comment
    /(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")/, // string
    /\b(import|from|export|default|const|let|function|return|if|else|for|while|of|in|new|type|interface|extends|as|typeof|keyof|void|null|undefined|true|false|switch|case|break|continue|async|await)\b/, // keyword
    /\b(\d[\d_.]*(?:e-?\d+)?)\b/, // number
    /(<\/?[A-Z][\w.]*|<\/?[a-z][\w-]*(?=[\s>/])|\/?>)/, // tag
    /\b([a-zA-Z_$][\w$]*)(?=\()/, // call
  ]
    .map((r) => r.source)
    .join('|'),
  'g',
);
const KINDS: Kind[] = ['comment', 'string', 'keyword', 'number', 'tag', 'call'];

/** Splits code into lines of colored runs. */
function tokenize(code: string): { kind: Kind; text: string }[][] {
  const lines: { kind: Kind; text: string }[][] = [[]];
  const push = (kind: Kind, text: string) =>
    text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ kind, text: part });
    });
  let last = 0;
  for (const m of code.matchAll(TOKENS)) {
    push('plain', code.slice(last, m.index));
    push(KINDS[m.slice(1).findIndex((g) => g !== undefined)] ?? 'plain', m[0]);
    last = m.index + m[0].length;
  }
  push('plain', code.slice(last));
  return lines;
}

interface CodeBlockProps {
  code: string;
  /** File name or a short caption for the header. */
  title?: string;
  /** Lines to show before "Show all". */
  collapsed?: number;
  /** Prose such as a prompt: wraps, and is not colored. */
  prose?: boolean;
  lineNumbers?: boolean;
  copyLabel?: string;
}

export function CodeBlock({ code, title, collapsed = 30, prose = false, lineNumbers = false, copyLabel }: CodeBlockProps) {
  const [all, setAll] = useState(false);
  const count = code.split('\n').length;
  const long = !prose && count > collapsed + 6;
  return (
    <View bg="color-2" rounded="4" borderWidth={1} borderColor="border-color" overflow="hidden">
      <XStack items="center" justify="space-between" pl="4" pr="2" py="2" borderBottomWidth={1} borderBottomColor="border-color" gap="3">
        <Text fontFamily="mono" fontSize="2" color="muted" numberOfLines={1} shrink={1}>
          {title ?? ' '}
        </Text>
        <CopyButton value={code} label={copyLabel} />
      </XStack>
      {prose ? (
        <Text fontFamily="mono" fontSize="3" lineHeight={21} p="4" selectable>
          {code}
        </Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 16, minWidth: '100%' }}>
          <Lines code={code} limit={long && !all ? collapsed : Infinity} numbers={lineNumbers} />
        </ScrollView>
      )}
      {long ? (
        <View py="2.5" items="center" borderTopWidth={1} borderTopColor="border-color" bg="transparent hover:color-3" onPress={() => setAll((v) => !v)} accessibilityRole="button">
          <Text fontSize="2" fontWeight="600">{all ? 'Show less' : `Show all ${count} lines`}</Text>
        </View>
      ) : null}
    </View>
  );
}

const Lines = memo(function Lines({ code, limit, numbers }: { code: string; limit: number; numbers: boolean }) {
  const theme = useTheme();
  const { fonts } = useConfig();
  const green = useTheme('green');
  const blue = useTheme('blue');
  const amber = useTheme('amber');
  const lines = useMemo(() => tokenize(code.replace(/\n$/, '')), [code]);
  const ink: Record<Kind, string> = {
    plain: theme.color, comment: theme['color-9'], string: green['color-11'], keyword: theme['accent-11'], number: amber['color-11'], tag: blue['color-11'], call: blue['color-11'],
  };
  const font = { fontFamily: fonts.mono.face?.['400']?.normal ?? fonts.mono.family, fontSize: 12.5, lineHeight: 20 };
  const digits = String(lines.length).length;
  return (
    <RNView>
      {lines.slice(0, limit).map((line, i) => (
        <RNText key={i} selectable style={[font, { color: ink.plain, minHeight: 20 }, webStyle({ whiteSpace: 'pre' }) as object]}>
          {numbers ? <RNText style={[{ color: theme['color-7'] }, webStyle({ userSelect: 'none' }) as object]}>{`${String(i + 1).padStart(digits)}  `}</RNText> : null}
          {line.map((t, k) => (t.kind === 'plain' ? t.text : <RNText key={k} style={{ color: ink[t.kind] }}>{t.text}</RNText>))}
        </RNText>
      ))}
    </RNView>
  );
});
