import { Link, type Href } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { View } from '@kinora/ui/design';

type Props = Omit<ComponentProps<typeof View>, 'onPress' | 'children'> & { href: string; external?: boolean; onNavigate?: () => void; children: ReactNode };

/** A real link on the web, so it can open in a new tab, and a pressable on native. */
export function LinkBox({ href, external, onNavigate, children, ...props }: Props) {
  return (
    <Link href={href as Href} target={external ? '_blank' : undefined} onPress={onNavigate} asChild>
      <View {...props} accessibilityRole="link">
        {children}
      </View>
    </Link>
  );
}
