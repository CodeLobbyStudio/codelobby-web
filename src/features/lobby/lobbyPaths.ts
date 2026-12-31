/** The lobby section's three pages, side by side in its switch (LobbyShowcase). */
export const lobbyCategories = [
  {
    path: '/lobbies',
    icon: 'lobby',
    label: 'Moje lobby',
    title: 'Moje lobby',
    lead: 'Sesje, które prowadzisz i do których dołączasz.',
  },
  {
    path: '/lobbies/new',
    icon: 'plus',
    label: 'Utwórz lobby',
    title: 'Utwórz lobby',
    lead: 'Ustaw sesję i wybierz, nad czym będą pracować uczestnicy.',
  },
  {
    path: '/lobbies/join',
    icon: 'arrowRight',
    label: 'Dołącz kodem',
    title: 'Dołącz do lobby',
    lead: 'Wpisz kod albo wklej link otrzymany od prowadzącego.',
  },
] as const;

/** One of those three (a lobby itself and its editor keep the account's side navigation). */
export function isLobbyCategory(pathname: string) {
  return /^\/lobbies(?:\/(?:new|join))?\/?$/.test(pathname);
}
