import { guides } from './pages/guide/guides';
import { tabTitle } from './tabTitles';

export const siteAddress = 'https://codelobby.dev';

/**
 * The pages anyone can open, as search engines and assistants are told about them: each one's name, its whole
 * title (`tab`), a line about it, and whether it is to be found in a search. The documents and the contact page are
 * not: they carry the home address of the person who runs the site, which the law wants on them, but
 * nobody wants in search results.
 */
const pages = [
  {
    path: '/',
    title: 'Strona główna',
    description:
      'Platforma do zajęć z Javy: tworzysz lobby z zadaniami, uczestnicy piszą kod w przeglądarce, a testy sprawdzają go same. Ranking szybkości. Bezpłatnie.',
    searchable: true,
  },
  {
    path: guides[0].path,
    title: guides[0].title,
    description:
      'Laboratorium, lekcja, kolokwium próbne albo konkurs z Javy online: przebieg sesji, własne zadania i testy, oceny, liczba osób i dane uczestników.',
    searchable: true,
  },
  {
    path: guides[1].path,
    title: guides[1].title,
    description:
      'Skąd się bierze ranking szybkości kodu w Javie, jak przebiega pomiar, kiedy jest remis i czego taki pomiar nie mówi.',
    searchable: true,
  },
  {
    path: guides[2].path,
    title: guides[2].title,
    description:
      'Formalny dowód, że ranking szybkości kodu z prawdopodobieństwem co najmniej 95% nikomu nie daje gorszego miejsca, niż się należy, oraz wyniki prób.',
    searchable: true,
  },
  {
    path: '/kontakt',
    title: 'Kontakt',
    description:
      'Jak napisać do CodeLobby: pomoc z kontem, zgłoszenia błędów, dane osobowe i współpraca.',
    searchable: false,
  },
  {
    path: '/regulamin',
    title: 'Regulamin',
    description:
      'Zasady korzystania z CodeLobby: wspólnych sesji programowania w Javie z oceną i rankingiem.',
    searchable: false,
  },
  {
    path: '/polityka-prywatnosci',
    title: 'Polityka prywatności',
    description:
      'Jakie dane zbiera CodeLobby, po co, jak długo je trzyma i jakie masz prawa.',
    searchable: false,
  },
];

export const publicPages: readonly {
  path: string;
  title: string;
  tab: string;
  description: string;
  searchable: boolean;
}[] = pages.map((page) => ({ ...page, tab: tabTitle(page.path, page.title) }));
