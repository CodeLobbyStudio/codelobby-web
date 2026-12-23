import { useInsertionEffect } from 'react';

/** What a rule may ask about the whole document (styles: `html.has-<mark>`). */
type Mark =
  | 'legal-page'
  | 'contact-page'
  | 'profile-showcase'
  | 'lobby-showcase'
  | 'team-page'
  | 'account-sheet'
  | 'home'
  | 'home-night'
  | 'home-show'
  | 'covered-page'
  | 'auth-shell'
  | 'account-shell'
  | 'sidebar-person'
  | 'workspace-ide'
  | 'workspace-page-ide'
  | 'workspace-phone'
  | 'workspace-page-alert'
  | 'quiet-wait';

/** How many elements now in the document carry each mark. */
const carried = new Map<Mark, number>();

/**
 * Put inside an element, says on <html> that such an element is in the document: the class
 * `has-<mark>` is there for as long as at least one is. It stands in for `html:has(.legal-page)`
 * and `body:has(.legal-page) .site-footer`: with those the browser searched the whole document
 * again after every element added or removed anywhere, and styled far more than had changed.
 *
 * The class changes within the commit that puts the elements in and takes them out (an insertion
 * effect), so always before the page is painted; and it stays while React keeps the elements in
 * the document, also hidden ones (a suspended page), just as :has() saw them. Inside that commit
 * it goes a moment before its element does, and the browser may work out styles in between. So a
 * `has-<mark>` rule must not style an element that outlives a change between two components with
 * the same mark (the lobby's list and its room, the profile and the task form): its animation
 * would start again.
 */
export function RootMark({ has }: { has: Mark }) {
  useInsertionEffect(() => {
    const root = document.documentElement;
    carried.set(has, (carried.get(has) ?? 0) + 1);
    root.classList.add(`has-${has}`);
    return () => {
      const left = (carried.get(has) ?? 1) - 1;
      carried.set(has, left);
      if (left === 0) root.classList.remove(`has-${has}`);
    };
  }, [has]);
  return null;
}
