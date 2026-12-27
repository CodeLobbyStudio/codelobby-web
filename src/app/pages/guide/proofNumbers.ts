/**
 * The numbers of the proof's page, each from a trial that can be run again:
 * simulations: SpeedRankingErrorRateTest (codelobby-runner), copies and machines, audit and attacks:
 * codelobby-infra/audyt-oceniania. Never written from memory: a new trial replaces them.
 */
export type SimulationRow = {
  name: string;
  rankings: number;
  /** Per cent: of the row's worst case, the upper end of the exact 99 % interval. */
  worst: number;
  /** Rankings in which anybody got a worse place than is theirs. */
  wrong: number;
};

export const simulations: readonly SimulationRow[] = [
  { name: 'Cichy komputer (2%)', rankings: 240000, worst: 0.761, wrong: 0 },
  {
    name: 'Niespokojny komputer (6%)',
    rankings: 240000,
    worst: 0.507,
    wrong: 0,
  },
  {
    name: 'Rzadkie, bardzo duże błędy',
    rankings: 240000,
    worst: 0.564,
    wrong: 0,
  },
  {
    name: 'Co dziesiąty pomiar spóźniony',
    rankings: 240000,
    worst: 0.587,
    wrong: 0,
  },
  {
    name: 'Komputer zwalnia w trakcie rundy',
    rankings: 240000,
    worst: 0.598,
    wrong: 18,
  },
  {
    name: 'Obca praca w środku rundy',
    rankings: 240000,
    worst: 1.07,
    wrong: 396,
  },
  {
    name: 'Programy z własnymi wahaniami',
    rankings: 240000,
    worst: 0.541,
    wrong: 28,
  },
  {
    name: 'Krótkie programy, równe czasy',
    rankings: 240000,
    worst: 0.755,
    wrong: 0,
  },
  { name: 'Awarie w trakcie', rankings: 240000, worst: 0.598, wrong: 0 },
];

export const copies = { programs: 8, rankings: 6, pairs: 168, wrong: 0 };

export const machines = {
  task: 'Największe jezioro',
  rows: [
    { name: 'Rekurencja', server: 0.88, laptop: 0.87 },
    { name: 'Zbiory rozłączne', server: 0.96, laptop: 0.95 },
    { name: 'Przeszukiwanie wszerz', server: 1.0, laptop: 1.0 },
    { name: 'Stos', server: 1.01, laptop: 1.02 },
    { name: 'Wszerz, z wypisywaniem', server: 1.85, laptop: 1.88 },
  ],
};

export const audit = {
  tasks: 117,
  topics: 51,
  solutions: 1413,
  /** Solutions accepted by one judge and refused by the other. */
  wrong: 0,
  /** Per cent of solutions, as above. */
  upper: 0.326,
  /** Refused by both, but for another reason or stopped at another test. */
  otherReason: 13,
  attacks: 79,
};

/** Who read the proof and stands by it. Filled in only once that person has done so and agreed. */
export const review = {
  name: 'Szymon Wojtasik',
  role: 'odpowiedzialny w CodeLobby za poprawność oceniania',
  date: '30 grudnia 2026',
};
