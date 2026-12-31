/** The colors of „Utwórz lobby”: in a list each person keeps one by their place. */
export const avatarTones = [
  'pink',
  'blue',
  'lime',
  'peach',
  'mint',
  'lilac',
] as const;

export type AvatarTone = (typeof avatarTones)[number];

/** The first character of a word, whole also when it is an emoji. */
export function firstLetter(word: string | undefined) {
  return [...(word ?? '')][0] ?? '';
}

/** "Ada Nowak" → "AN"; a single word gives its first letter. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    firstLetter(parts[0]) + (parts.length > 1 ? firstLetter(parts.at(-1)) : '')
  ).toUpperCase();
}
