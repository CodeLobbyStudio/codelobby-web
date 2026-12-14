/**
 * The home page's sections in their order on the page. Those with a label have a link in the
 * header, lit while the section is on screen; the last ones only end the one before.
 */
export const homeSections: readonly { id: string; label?: string }[] = [
  { id: 'jak-to-dziala', label: 'Jak to działa' },
  { id: 'edytor', label: 'Edytor' },
  { id: 'ranking', label: 'Ranking' },
  { id: 'dwa-dni' },
];
