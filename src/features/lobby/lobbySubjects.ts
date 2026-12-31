/** The pastels of the rows' marks, as of a lobby's tasks. */
export const subjectTones = ['mint', 'blue', 'lime', 'pink', 'lilac'] as const;
export type SubjectTone = (typeof subjectTones)[number];

/** What a session is of, its number or group aside: „Laboratorium 3” and „Laboratorium 4” are one. */
function subjectOf(name: string) {
  const words = name
    .toLocaleLowerCase('pl')
    .replace(/[^\p{L}]+/gu, ' ')
    .trim();
  return words || name;
}

/**
 * A color for each session, the same for all of one subject, so they are found by it at a glance.
 * Given out from the oldest: a new session changes no color of the others.
 */
export function tonesOf(sessions: readonly { id: number; name: string }[]) {
  const given = new Map<string, SubjectTone>();
  const tones = new Map<number, SubjectTone>();
  for (const { id, name } of [...sessions].sort((a, b) => a.id - b.id)) {
    const subject = subjectOf(name);
    if (!given.has(subject))
      given.set(subject, subjectTones[given.size % subjectTones.length]!);
    tones.set(id, given.get(subject)!);
  }
  return tones;
}
