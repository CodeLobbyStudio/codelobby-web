/**
 * Pages of the site that are still being made. While developing they have their place in the
 * header and their own address (with no content yet, only the parts other pages already link
 * to); a production build has neither a link to them nor the page, so nothing published leads
 * nowhere. Made, a page moves out of this list.
 */
export const plannedPages: readonly {
  label: string;
  path: string;
  sections?: readonly { id: string; title: string }[];
}[] = [];

/**
 * „Zespół” (pages/team) is made but taken out for now, while developing too: neither a link to it
 * nor its address. To bring it back put it in the list above.
 */
export const teamPage = { label: 'Zespół', path: '/zespol' };
