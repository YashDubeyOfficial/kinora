import type { ReactNode } from 'react';

export type Section = 'charts' | 'components' | 'motion' | 'laboratory' | 'templates';

export type Control =
  | { type: 'boolean'; name: string; label?: string; value: boolean }
  | { type: 'number'; name: string; label?: string; min: number; max: number; step?: number; value: number }
  | { type: 'select'; name: string; label?: string; options: readonly string[]; value: string };

export type Values = Record<string, any>;

export interface Demo {
  /** Matches the file name in packages/ui/src. */
  slug: string;
  /** Knobs shown under "Variables". Their names are real props. */
  controls?: Control[];
  /** Draws the preview. `seed` changes when someone presses Shuffle. */
  render: (values: Values, seed: number) => ReactNode;
  /** Usage code. `$props` is replaced with the knobs that differ from their defaults. */
  usage: string;
  /** Adds a button that feeds new data to the preview. */
  shuffle?: boolean;
  /**
   * How the preview sits in the phone. `scroll` pads and centers it, `fill`
   * gives it the whole screen.
   */
  frame?: 'scroll' | 'fill';
  /** Status bar ink for `fill` previews that bring their own background. */
  ink?: 'light' | 'dark';
}

/** Metadata that scripts/build-registry.mjs reads out of the source. */
export interface RegistryItem {
  slug: string;
  section: Section;
  file: string;
  name: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  keep: string | null;
  lines: number;
  props: { name: string; type: string; required: boolean; default: string | null; description: string }[];
  files: string[];
  packages: string[];
}
