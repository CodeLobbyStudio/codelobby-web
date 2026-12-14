export type Side = 'left' | 'right';
export type Answer = Side | 'same';

export type SpeedPair = {
  names: Record<Side, string>;
  codes: Record<Side, readonly string[]>;
  /** Milliseconds, a round after a round. */
  rounds: readonly Record<Side, number>[];
  /** The time axis: its ends and the times written under it. */
  axis: { from: number; to: number; ticks: readonly number[] };
  answer: Answer;
  verdict: string;
  why: string;
};

const roundsOf = (left: readonly number[], right: readonly number[]) =>
  left.map((time, round) => ({ left: time, right: right[round]! }));

/**
 * Two pairs measured on one computer (Java 21, every run in a fresh JVM, warmed up, eight rounds,
 * the order drawn in each), and judged like in the ranking (the runner's SpeedRanking): both are
 * decided at once, after these eight rounds.
 */
export const speedPairs: readonly SpeedPair[] = [
  {
    names: { left: 'Szukanie po kolei', right: 'Wyszukiwanie binarne' },
    codes: {
      left: [
        '// nums: 100 000 posortowanych liczb',
        'for (int i = 0; i < nums.length; i++) {',
        '    if (nums[i] == target) return i;',
        '}',
        'return -1;',
      ],
      right: [
        '// nums: 100 000 posortowanych liczb',
        'int low = 0, high = nums.length - 1;',
        'while (low <= high) {',
        '    int mid = low + (high - low) / 2;',
        '    if (nums[mid] == target) return mid;',
        '    if (nums[mid] < target) low = mid + 1;',
        '    else high = mid - 1;',
        '}',
        'return -1;',
      ],
    },
    rounds: roundsOf(
      [6.8711, 6.2009, 6.3102, 6.0027, 6.0317, 5.9932, 7.2476, 5.9913],
      [0.0667, 0.065, 0.0654, 0.0654, 0.0653, 0.0655, 0.0741, 0.0712],
    ),
    axis: { from: -0.3, to: 9, ticks: [0, 2, 4, 6, 8] },
    answer: 'right',
    verdict: 'Wyszukiwanie binarne, 93 razy szybciej.',
    why: 'Dłuższy kod wygrał każdą rundę, a runda to tysiąc szukań. Po kolei trzeba sprawdzić średnio 50 tysięcy liczb. Wyszukiwanie binarne w każdym kroku odrzuca połowę, więc kończy najwyżej po 17 krokach.',
  },
  {
    names: { left: 'Wiersz po wierszu', right: 'Kolumna po kolumnie' },
    codes: {
      left: [
        'long sum = 0;',
        'for (int i = 0; i < n; i++)',
        '    for (int j = 0; j < n; j++)',
        '        sum += grid[i][j];',
        'return sum;',
      ],
      right: [
        'long sum = 0;',
        'for (int i = 0; i < n; i++)',
        '    for (int j = 0; j < n; j++)',
        '        sum += grid[j][i];',
        'return sum;',
      ],
    },
    rounds: roundsOf(
      [1.74, 1.8728, 1.8305, 2.1517, 2.2691, 2.2977, 2.1253, 2.5694],
      [
        73.5764, 84.6735, 107.3823, 60.3544, 63.6855, 83.8288, 74.2201,
        103.8738,
      ],
    ),
    axis: { from: -4, to: 112, ticks: [0, 25, 50, 75, 100] },
    answer: 'left',
    verdict: 'Wiersz po wierszu, 37 razy szybciej.',
    why: 'Różnią się tylko kolejnością dwóch liter. Pierwszy kod czyta pamięć po kolei, drugi przy każdym kroku skacze do innego wiersza. Przewaga powtórzyła się w każdej z ośmiu rund, więc ranking od razu daje wyższe miejsce.',
  },
];

/** The middle time of a side (of the two in the middle, their mean). */
export function middleTime(pair: SpeedPair, side: Side) {
  const times = pair.rounds.map((round) => round[side]).sort((a, b) => a - b);
  const half = times.length / 2;
  return (times[Math.floor(half - 0.5)]! + times[Math.floor(half)]!) / 2;
}
