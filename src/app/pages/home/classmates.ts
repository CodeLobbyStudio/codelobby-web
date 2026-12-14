export type Mail = {
  text: string;
  at: string;
  /** Something is attached. Ola's second mail says so too, and nothing is. */
  clip?: true;
};

export type Classmate = {
  name: string;
  /** What comes from them without a lobby, one mail after another. */
  mails: readonly Mail[];
  /** The same person in the lobby's results: a word that answers the mails, and how it went. */
  note: string;
  passed: number;
  place?: number;
  time?: string;
};

export const tests = 8;

/** The same people in the same rows on both days, and those of the films (filmParts.tsx) among them. */
export const classmates: readonly Classmate[] = [
  {
    name: 'Maja Zięba',
    mails: [
      { text: 'final_2_poprawiony.zip', at: '11:52', clip: true },
      { text: 'final_3_NAPRAWDĘ_OSTATNI.zip', at: '12:07', clip: true },
      { text: 'Proszę jednak otworzyć final_2', at: '12:31' },
    ],
    note: 'Jedna wersja, od razu ostatnia',
    place: 1,
    passed: 8,
    time: '12 ms',
  },
  {
    name: 'Tomek Wójcik',
    mails: [
      { text: 'U mnie działa, zrzut w załączniku', at: '11:58', clip: true },
      { text: 'Dziwne, u mnie dalej działa', at: '12:20' },
      { text: 'Nagrałem film, jak działa', at: '12:45', clip: true },
    ],
    note: 'Działa nie tylko u niego',
    place: 1,
    passed: 8,
    time: '12 ms',
  },
  {
    name: 'Ola Mazur',
    mails: [
      { text: 'Zapomniałam załącznika', at: '12:01' },
      { text: 'Teraz już z załącznikiem', at: '12:02' },
      { text: 'Ojej', at: '12:03' },
    ],
    note: 'Załącznik niepotrzebny',
    place: 3,
    passed: 8,
    time: '19 ms',
  },
  {
    name: 'Piotr Kubiak',
    mails: [
      { text: 'Re: Re: Re: nie kompiluje się', at: '12:14' },
      { text: 'Pies zjadł mi średnik', at: '12:26' },
      { text: 'Re: Re: Re: Re: to nie był pies', at: '12:50' },
    ],
    note: 'Edytor znalazł średnik',
    place: 4,
    passed: 8,
    time: '31 ms',
  },
  {
    name: 'Kuba Lis',
    mails: [
      { text: 'Dzień dobry, tu mama Kuby', at: '12:40' },
      { text: 'Dzień dobry, tu tata Kuby', at: '12:58' },
      { text: 'Tu Kuba. Do kiedy to było?', at: '13:15' },
    ],
    note: 'Oddał sam, bez mamy',
    place: 5,
    passed: 8,
    time: '44 ms',
  },
  {
    name: 'Kinga Nowak',
    mails: [
      { text: 'zadanie_moje.docx', at: '23:59', clip: true },
      { text: 'zdjęcie_monitora.jpg', at: '00:04', clip: true },
      { text: 'A można oddać na kartce?', at: '00:11' },
    ],
    note: 'Już nie w Wordzie',
    passed: 5,
  },
];

/**
 * Whose next mail comes, in turn: never two in a row from one person, everyone's all in the end.
 * The first comes before anything has been read, so it is one that is funny by itself: Piotr's dog.
 */
export const comes: readonly number[] = [3, 2, 4, 0, 2, 5, 1, 4, 0, 3, 5, 1];

/** Unread when one comes to the page. (From 105 to 121 the word after the number stays the same.) */
export const unread = 105;
