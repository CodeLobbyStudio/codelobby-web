import type { ComponentType } from 'react';
import { CreateScene, JoinScene, ResultsScene, SolveScene } from './filmScenes';

export type FilmStep = {
  /** How long the step stays. */
  ms: number;
  /** Where the pointer goes in it (a data-point of the scene), and clicks: the next step answers. */
  click?: string;
  /** The pointer lies on it that much longer before it presses: it lights up under it. */
  rests?: number;
  /** Someone writes in it: the pointer hides meanwhile, as it does in life. */
  writes?: boolean;
};

export type Film = {
  /** What it is about, not a call to do it: the buttons above the films are those. */
  title: string;
  /** What the film shows, for people who do not see it. */
  about: string;
  /** The three things done, each with the step it begins at. */
  parts: readonly {
    from: number;
    text: string;
    /** On a phone: in one line, a third of the screen wide. */
    short: string;
  }[];
  steps: readonly FilmStep[];
  /** The step at which another screen comes. */
  turnsAt: number;
  /** The first screen is one long page: going between parts on it scrolls it. */
  scrolls?: boolean;
  scene: ComponentType<{ step: number }>;
};

/** The pointer goes there, presses, and the page answers as it lets go (FilmPointer). */
const clickMs = 940;

/**
 * The films of the home page: what each shows, in steps with their times. First what it is all for,
 * the code and the ranking (it is what the first screen of the page shows), then how to begin.
 */
export const films: readonly Film[] = [
  {
    title: 'Kodowanie',
    about:
      'Uczestnik czyta zadanie, pisze kod z podpowiedziami edytora, uruchamia testy, wszystkie przechodzą, i oddaje rozwiązanie.',
    parts: [
      { from: 0, text: 'Pisz z podpowiedziami', short: 'Pisz kod' },
      { from: 4, text: 'Uruchom testy', short: 'Uruchom testy' },
      { from: 8, text: 'Oddaj rozwiązanie', short: 'Oddaj' },
    ],
    steps: [
      { ms: 1100 },
      { ms: 1250 },
      { ms: 1500 },
      { ms: 500 },
      { ms: 600 },
      { ms: clickMs, click: 'run' },
      { ms: 700 },
      { ms: 2300 },
      { ms: 600 },
      { ms: clickMs + 300, click: 'submit', rests: 300 },
      { ms: 1000 },
      { ms: clickMs, click: 'send' },
      { ms: 2800 },
    ],
    turnsAt: 12,
    scene: SolveScene,
  },
  {
    title: 'Wyniki',
    about:
      'Prowadzący widzi, ile osób zaliczyło zadanie, porównuje czasy w rankingu, w którym dwie osoby dzielą pierwsze miejsce, i otwiera kod jednej z nich.',
    parts: [
      { from: 0, text: 'Zobacz, ile osób zaliczyło', short: 'Wyniki' },
      { from: 1, text: 'Porównaj czasy w rankingu', short: 'Ranking' },
      { from: 2, text: 'Zajrzyj do czyjegoś kodu', short: 'Czyjś kod' },
    ],
    steps: [
      { ms: 2600 },
      { ms: 3600 },
      { ms: 1900 },
      { ms: clickMs, click: 'person' },
      { ms: 3400 },
    ],
    turnsAt: 4,
    scrolls: true,
    scene: ResultsScene,
  },
  {
    title: 'Nowe lobby',
    about:
      'Prowadzący wpisuje nazwę lobby, wybiera zadanie, sprawdza podsumowanie i tworzy lobby. Kopiuje link z kodem i patrzy, jak uczestnicy dołączają.',
    parts: [
      { from: 0, text: 'Nazwij lobby i wybierz zadanie', short: 'Ustaw sesję' },
      { from: 8, text: 'Sprawdź i utwórz lobby', short: 'Utwórz' },
      { from: 11, text: 'Wyślij grupie kod albo link', short: 'Wyślij kod' },
    ],
    steps: [
      { ms: 900 },
      { ms: clickMs, click: 'name' },
      { ms: 1600, writes: true },
      { ms: clickMs, click: 'next' },
      { ms: 900 },
      { ms: clickMs, click: 'task' },
      { ms: 550 },
      { ms: clickMs, click: 'next' },
      { ms: 1500 },
      { ms: clickMs, click: 'next' },
      { ms: 1500 },
      { ms: 600 },
      { ms: clickMs, click: 'link' },
      { ms: 900 },
      { ms: 480 },
      { ms: 480 },
      { ms: 480 },
      { ms: 2200 },
    ],
    turnsAt: 10,
    scene: CreateScene,
  },
  {
    title: 'Dołączanie',
    about:
      'Uczestnik wpisuje ośmioznakowy kod, klika „Dołącz” i czeka z grupą na start sesji. Gdy prowadzący ją zacznie, zadanie otwiera się wszystkim naraz.',
    parts: [
      { from: 0, text: 'Wpisz kod od prowadzącego', short: 'Wpisz kod' },
      { from: 3, text: 'Kliknij „Dołącz”', short: 'Dołącz' },
      { from: 5, text: 'Zacznijcie wszyscy naraz', short: 'Zacznijcie' },
    ],
    steps: [
      { ms: 900 },
      { ms: clickMs, click: 'track' },
      { ms: 2100, writes: true },
      { ms: 600 },
      { ms: clickMs, click: 'join' },
      { ms: 2600 },
      { ms: 3000 },
    ],
    turnsAt: 5,
    scene: JoinScene,
  },
];
