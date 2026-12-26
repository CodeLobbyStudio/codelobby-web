import { methodPath, proofPath, teachersPath } from './pages/guide/guides';

/**
 * The whole title of the pages people look for in a search: the words they would type, and what the page is.
 * The first title („Wspólne sesje programowania w Javie”) was taken by Google for „programowanie
 * współbieżne”, another subject altogether. The home page starts with the name: it is looked for by it.
 * About 60 letters at most, or the result cuts them. Elsewhere the page's name with „— CodeLobby”.
 */
const searched: Record<string, string> = {
  '/': 'CodeLobby: platforma do zajęć z programowania w Javie',
  [teachersPath]:
    'Jak poprowadzić zajęcia z Javy online, krok po kroku — CodeLobby',
  [methodPath]: 'Ranking szybkości kodu w Javie: jak mierzymy — CodeLobby',
  [proofPath]: 'Dowód uczciwości rankingu szybkości kodu — CodeLobby',
};

export const tabTitle = (path: string, name: string) =>
  searched[path] ?? `${name} — CodeLobby`;
