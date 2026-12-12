import { firstLetter, initials } from '../../shared/avatar';
import { polish } from '../workspace/runTypes';
import {
  anchorKey,
  referenceLabel,
  type SpeedRanking,
  type SpeedRankingRow,
  type SpeedRelation,
} from './lobbyApi';
import type { Person } from './lobbyPeople';
import { onceNeeded } from '../../shared/onceNeeded';

/**
 * A task's speed ranking as the results show it. One number says how fast a solution is: its
 * speed as a share of the task's reference solution (100%), so more is faster, a taller bar is
 * faster and the words beside it ("25% szybciej") are the same number again.
 */

/** Where a participant's bar or row leads: their submitted code, for the host. */
export type ResultLink = {
  to: string;
  state?: unknown;
  /** The row the host just came back from. */
  recent?: boolean;
  /** The row's element id, to bring it into view on the way back. */
  id: string;
  /** Fetches what that page needs, before the click. */
  ahead: () => Promise<unknown>;
};

export type Medal = 'gold' | 'silver' | 'bronze';

/** One measured solution: a participant's or a reference. */
export type Measured = {
  key: string;
  kind: 'person' | 'reference';
  /** "Celina Wiśniewska", "Ty", "Uczestnik 2" or the reference's own name. */
  name: string;
  /** The student number, for the host. */
  detail?: string;
  /** Under its bar: the first name, and the initials where there is little room. */
  short: string;
  tiny: string;
  mine?: boolean;
  /** The reference every speed is a share of. */
  anchor?: boolean;
  /** Speed as a percentage of the anchor's; `slowest` and `fastest`: where the result most
   * likely lies (the 95% interval of the middle value, not the slowest and the fastest round). */
  speed: number;
  slowest: number;
  fastest: number;
  /** The same in words: "25% szybciej", "podobnie szybko". */
  words: string;
  cpuMs: number;
  tone: string;
  link?: ResultLink;
};

/** Everyone who shares a place. */
export type Place = { place: number; medal?: Medal; people: Measured[] };

export type RankingView = { places: Place[]; references: Measured[] };

/**
 * Colours of the participants, from the fastest: one for each of the lobby's at most 20 places,
 * the same in the chart and in the table. CodeLobby's own cool colours around the brand violet
 * (#5a4fe0, its darker #4c42d1, the accent #aca8f6, the blue of the avatars, the pale blue of the
 * code tiles) with their sky, navy and magenta shades: one related family reads as harmonious
 * (Schloss and Palmer). No orange, no pinks (the references are the only reds) and nothing green
 * (passed tests). As the colours are related, light and dark take turns: each next one as far
 * (CIEDE2000) from all before it as possible (Glasbey et al.) and at least 30 from the one right
 * before it, so two bars side by side never look alike.
 */
const personTones = [
  '#5a4fe0',
  '#bfdbfe',
  '#8a2d98',
  '#f096fe',
  '#0685b6',
  '#bd60cc',
  '#51b7eb',
  '#25569e',
  '#aca8f6',
  '#413aa0',
  '#5b9dff',
  '#a347b2',
  '#d6ccfd',
  '#4c42d1',
  '#8bb9fd',
  '#d879e6',
  '#0f6c93',
  '#b4e2fd',
  '#2a6cc9',
  '#7bd0fe',
];
const mineTone = '#ff4286';
const referenceTone = '#ff6e66';

const medals: Record<number, Medal> = { 1: 'gold', 2: 'silver', 3: 'bronze' };

const decimal = onceNeeded(
  () => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 }),
);

/** Whole milliseconds: tenths are below what the measurement can tell, and digits line up. */
export function milliseconds(value: number) {
  return value < 1 ? '<1 ms' : `${Math.round(value)} ms`;
}

export function peopleCount(count: number) {
  return `${count} ${polish(count, 'osoba', 'osoby', 'osób')}`;
}

/** 125 → "125%"; what runs hundreds of times slower is still not nothing. */
export function percent(speed: number) {
  return speed < 1 ? '<1%' : `${speed}%`;
}

/** A time relative to the anchor (0.8) as a speed: 125 (%). */
export function speedOf(relativeTime: number) {
  return Math.round(100 / relativeTime);
}

/**
 * The speed in words. Within the measurement's margin it says so instead of a difference that may
 * not be there; from twice as fast (or slow) on, times read better than percent.
 */
export function speedWords(relativeTime: number, relation?: SpeedRelation) {
  if (relation === 'EQUIVALENT') return 'tak samo szybko';
  if (relation === 'UNDECIDED') return 'podobnie szybko';
  const speed = speedOf(relativeTime);
  if (speed === 100) return 'tak samo szybko';
  if (speed >= 200) return `${decimal().format(speed / 100)}× szybciej`;
  if (speed > 100) return `${speed - 100}% szybciej`;
  return relativeTime >= 2
    ? `${decimal().format(relativeTime)}× wolniej`
    : `${100 - speed}% wolniej`;
}

function measured(row: {
  relativeTime: number;
  lower: number;
  upper: number;
  cpuMs: number;
  relation?: SpeedRelation;
}) {
  return {
    speed: speedOf(row.relativeTime),
    slowest: speedOf(row.upper),
    fastest: speedOf(row.lower),
    words: speedWords(row.relativeTime, row.relation),
    cpuMs: row.cpuMs,
  };
}

/** The letters in a person's circle: "Ada Nowak" → "AN", "Uczestnik 3" → "U3". */
export function tinyName(name: string) {
  return name.startsWith('Uczestnik ')
    ? name.replace(/^Uczestnik #?/, 'U')
    : initials(name);
}

/** First names for under the bars; two people of one name get their surname's initial too. */
function shortNames(names: string[]) {
  const first = names.map((name) => name.trim().split(/\s+/)[0] ?? name);
  return names.map((name, index) => {
    const rest = name.trim().split(/\s+/).slice(1);
    return rest.length && first.filter((one) => one === first[index]).length > 1
      ? `${first[index]} ${firstLetter(rest.at(-1))}.`
      : first[index]!;
  });
}

/** Fastest first; who shares a place stands together. */
export function byPlace(entries: SpeedRankingRow[]) {
  return [...entries].sort(
    (a, b) => a.bestRank - b.bestRank || a.relativeTime - b.relativeTime,
  );
}

/**
 * The ranking's places. A participant's place is one more than the number of those clearly faster
 * (the Runner's bestRank), so everyone nobody can be told to be faster than shares the first.
 */
export function rankingView(
  ranking: SpeedRanking,
  people: Map<number, Person>,
  isHost: boolean,
  linkFor: (userId: number) => ResultLink | undefined,
): RankingView {
  const anchor = anchorKey(ranking);
  const references = ranking.references
    .map((reference): Measured => {
      // Just the reference's own name ("Binarnie"); older lobbies fall back to a level name.
      const name =
        ranking.slots.find(({ key }) => key === reference.level)?.label ??
        referenceLabel(ranking, reference.level);
      const isAnchor = reference.level === anchor;
      return {
        ...measured(reference),
        key: 'reference-' + reference.level,
        kind: 'reference',
        name,
        short: name,
        tiny: initials(name),
        anchor: isAnchor,
        ...(isAnchor && { words: 'punkt odniesienia' }),
        tone: referenceTone,
      };
    })
    .sort((a, b) => b.speed - a.speed);

  const rows = byPlace(ranking.entries);
  let others = 0;
  const names = rows.map((row) =>
    row.mine
      ? 'Ty'
      : isHost
        ? ((row.userId === undefined
            ? undefined
            : people.get(row.userId)?.name) ?? `Uczestnik #${row.userId}`)
        : `Uczestnik ${++others}`,
  );
  const known = names.map((name) => !name.startsWith('Uczestnik '));
  const shorts = shortNames(names);
  const places: Place[] = [];
  rows.forEach((row, index) => {
    const name = names[index]!;
    if (places.at(-1)?.place !== row.bestRank)
      places.push({
        place: row.bestRank,
        medal: medals[row.bestRank],
        people: [],
      });
    places.at(-1)!.people.push({
      ...measured(row),
      key: 'person-' + (row.userId ?? `anon-${index}`),
      kind: 'person',
      name,
      detail:
        isHost && row.userId !== undefined
          ? people.get(row.userId)?.detail
          : undefined,
      // "Uczestnik 3" keeps its number: the first word alone would name everyone alike.
      short: known[index] ? shorts[index]! : name,
      tiny: row.mine ? 'Ty' : tinyName(name),
      mine: row.mine,
      tone: row.mine ? mineTone : personTones[index % personTones.length]!,
      link: row.userId === undefined ? undefined : linkFor(row.userId),
    });
  });
  return { places, references };
}

/** Why this place and not a better one: how many were clearly faster. */
export function placeReason({ place }: Place) {
  const ahead = place - 1;
  return ahead
    ? `${peopleCount(ahead)} ${polish(ahead, 'wyraźnie szybsza', 'wyraźnie szybsze', 'wyraźnie szybszych')}`
    : 'Nikt nie był wyraźnie szybszy';
}

/**
 * What a place means, with the ranking's own places as the example, as they can skip: four people
 * may share the first and the next one still be second, slower than only one of them for sure.
 */
export function placeRule({ places }: RankingView) {
  const examples = places
    .slice(1, 3)
    .map(({ place }) => `${place}. miejsce to ${peopleCount(place - 1)}`);
  return `Miejsce mówi, ile osób było wyraźnie szybszych${examples.length ? `: ${examples.join(', ')}` : ''}.`;
}

/** The ranking's main message in a sentence, over the chart. */
export function rankingMessage({ places }: RankingView) {
  const first = places[0]?.people ?? [];
  const [winner] = first;
  if (!winner) return undefined;
  if (first.length > 1)
    return `Pierwsze miejsce ${polish(first.length, 'zajmuje', 'dzielą', 'dzieli')} ${peopleCount(first.length)}: żadna nie była wyraźnie szybsza od ${first.length === 2 ? 'drugiej' : 'pozostałych'}.`;
  return winner.mine
    ? 'Twoje rozwiązanie jest najszybsze.'
    : `Najszybsze rozwiązanie: ${winner.name}, ${winner.words}${toReference(winner)}.`;
}

/** After the words, what they compare with: "25% szybciej" + " niż wzorzec". */
export function toReference({ words }: Measured) {
  return words.endsWith('szybko') ? ' jak wzorzec' : ' niż wzorzec';
}
