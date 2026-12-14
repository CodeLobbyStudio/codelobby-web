import type { TryScript } from './tryScripts';

/** One thing the editor does by itself, and how long until the next one. */
export type Beat = { ms: number } & (
  | {
      does:
        | 'clear'
        | 'wipe'
        | 'ready'
        | 'list'
        | 'down'
        | 'take'
        | 'next'
        | 'go'
        | 'erase'
        | 'explain'
        | 'rest';
    }
  | { does: 'type'; key: string }
);

const marks = {
  '…': { does: 'list', ms: 850 },
  '↓': { does: 'down', ms: 480 },
  '⏎': { does: 'take', ms: 560 },
  '⇥': { does: 'next', ms: 230 },
  '→': { does: 'go', ms: 380 },
  '⌫': { does: 'erase', ms: 60 },
} as const;

/** Nobody types like a clock: a breath after a word or a dot, the letters of a word uneven. */
const typeMs = 54;
const sway = [1, 0.84, 1.1, 0.94, 1.18, 0.9];
const breath = (key: string, index: number) =>
  /[ .]/.test(key) ? 1.6 : /[(<=]/.test(key) ? 1.3 : sway[index % sway.length]!;

/**
 * A part in time. What is not of it goes away first (nothing, when it goes on from the part before);
 * then it is written without a stop; at last what came of it stands for a moment. A click is
 * answered at once, by itself it first lets one see where it will write.
 */
export function beatsOf(
  { write, explain, rest }: Pick<TryScript, 'write' | 'explain' | 'rest'>,
  asked = false,
): readonly Beat[] {
  return [
    { does: 'clear', ms: 120 },
    { does: 'wipe', ms: 26 },
    { does: 'ready', ms: asked ? 60 : 300 },
    ...[...write].map(
      (key, index): Beat =>
        marks[key as keyof typeof marks] ?? {
          does: 'type',
          key,
          ms: Math.round(typeMs * breath(key, index)),
        },
    ),
    // First the error itself is seen, then what the editor says about it.
    { does: 'rest', ms: explain ? 460 : rest },
    ...(explain ? [{ does: 'explain', ms: rest } as const] : []),
  ];
}

/** About how long a part takes, for the line that fills up meanwhile. */
export const lengthOf = (script: TryScript, asked?: boolean) =>
  beatsOf(script, asked).reduce((sum, { ms }) => sum + ms, 0);
