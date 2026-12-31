import { canGoDark } from '../../app/dark';
import { canAnimate } from '../../app/pageTransition';
import './sheet.css';

/**
 * Asked as a white-panel screen comes (data-late, sheet.css): the page it comes from goes out first, and the
 * panel unfolds in the dark. After the evening that falls on the home page (home.css) a little later still.
 */
export function sheetLate() {
  if (typeof document === 'undefined') return undefined;
  const { classList } = document.documentElement;
  if (classList.contains('page-transition-dusk')) return 'dusk';
  return classList.contains('page-transition') &&
    !classList.contains('page-transition-auth') &&
    !classList.contains('page-transition-step')
    ? 'page'
    : undefined;
}

/** Marks a page change in which the white panel folds up (sheet.css). */
export const sheetFold = 'page-transition-fold';
const sheetHold = 'page-transition-hold';

/** Panels being left: a second click (or Escape after it) goes nowhere further. */
const leaving = new WeakSet<Element>();
const leavingMs = 1000;

/**
 * Leaving a white-panel screen (sheet.css) for a page ("Anuluj", Escape, "Wróć do ustawień", "Wróć na stronę
 * główną"): `then` goes there, and in that change of pages the panel folds up the way it unfolded while the
 * page already comes out under it. One after the other there was an empty dark moment between them.
 * `hold`: it stands until that page has been drawn (someone has just signed in, and nothing of it is ready).
 */
export function foldSheet(then: () => void, { hold = false } = {}) {
  const panel = document.querySelector('.account-sheet .auth-panel');
  if (!panel || !(canAnimate() || canGoDark())) {
    then();
    return;
  }
  if (leaving.has(panel)) return;
  leaving.add(panel);
  // Where the same panel stays after all, it can be left again.
  window.setTimeout(() => leaving.delete(panel), leavingMs);
  const { classList } = document.documentElement;
  classList.add(sheetFold);
  classList.toggle(sheetHold, hold);
  then();
  // It went there without any motion.
  if (!classList.contains('page-transition'))
    classList.remove(sheetFold, sheetHold);
}

/** A panel on its way in is never waited for longer (ms). */
const standsMs = 1200;

/** The white panel on screen has unfolded: left half open, it would jump. */
export async function panelStands() {
  const panel = document.querySelector('.account-sheet .auth-panel');
  const coming = panel?.getAnimations?.() ?? [];
  if (!coming.length) return;
  await Promise.race([
    Promise.all(
      coming.map((animation) => animation.finished.catch(() => undefined)),
    ),
    new Promise((over) => window.setTimeout(over, standsMs)),
  ]);
}

/** Until when a panel that comes back is the one that was there a moment ago. */
let keptUntil = 0;

/** The panel goes only for a try („Spróbuj ponownie”): back again, it does not unfold anew. */
export function keepPanel() {
  keptUntil = performance.now() + 20_000;
}

export function panelKept() {
  return performance.now() < keptUntil;
}

export function forgetPanel() {
  keptUntil = 0;
}
