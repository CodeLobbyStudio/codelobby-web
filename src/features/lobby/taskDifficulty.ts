/** A task's difficulty in words and in lit bars (as Linear draws priority). */
export const difficulties: Record<string, { label: string; bars: number }> = {
  EASY: { label: 'Łatwe', bars: 1 },
  MEDIUM: { label: 'Średnie', bars: 2 },
  HARD: { label: 'Trudne', bars: 3 },
};
