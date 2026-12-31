/** The guides, side by side in the switch under their title. */
export const guides = [
  {
    path: '/dla-prowadzacych',
    title: 'Dla prowadzących',
    short: 'Prowadzący',
    lead: 'Jak wygląda sesja, ile osób zmieści lobby, co widzą uczestnicy i co dzieje się z danymi.',
  },
  {
    path: '/jak-mierzymy-szybkosc',
    title: 'Jak mierzymy szybkość',
    short: 'Pomiar',
    lead: 'Skąd się bierze ranking szybkości, kiedy jest remis i czego pomiar nie mówi.',
  },
  {
    path: '/dowod-uczciwosci',
    title: 'Dowód uczciwości',
    short: 'Dowód',
    lead: 'Dowód, że ranking nie krzywdzi, i próby, w których staraliśmy się go złamać.',
  },
] as const;

export const teachersPath = guides[0].path;
export const methodPath = guides[1].path;
export const proofPath = guides[2].path;

/** Whether the address is one of the guides' (they share a switch, like the documents). */
export const isGuide = (pathname: string) =>
  guides.some(({ path }) => path === pathname.replace(/\/+$/, ''));
