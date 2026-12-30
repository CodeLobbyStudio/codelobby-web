import { useEffect, type RefObject } from 'react';

/** What fills the phone's screen: the task's text, the code, or how the tests went. */
export type PhoneView = 'brief' | 'code' | 'run';

export const phoneViews: readonly PhoneView[] = ['brief', 'code', 'run'];

/** Less is a browser's bar folding, not the keyboard. */
const keyboardPx = 120;

/**
 * The keyboard on the screen lies over the page: the page is told nothing, and the last lines of the code stay under
 * it. The workspace is made as tall as what is left above it (`--workspace-seen`), and `data-keyboard` says that it is
 * there.
 */
export function useKeyboardRoom(
  box: RefObject<HTMLElement | null>,
  on: boolean,
) {
  useEffect(() => {
    const seen = window.visualViewport;
    const element = box.current;
    if (!on || !seen || !element) return;
    const fit = () => {
      // Enlarged with two fingers, less of the page is seen too.
      const open =
        seen.scale < 1.05 && window.innerHeight - seen.height > keyboardPx;
      element.toggleAttribute('data-keyboard', open);
      if (open) {
        element.style.setProperty('--workspace-seen', `${seen.height}px`);
        // Safari moves the page up to show the caret, which is in sight by now.
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else element.style.removeProperty('--workspace-seen');
    };
    fit();
    seen.addEventListener('resize', fit);
    return () => {
      seen.removeEventListener('resize', fit);
      element.removeAttribute('data-keyboard');
      element.style.removeProperty('--workspace-seen');
    };
  }, [box, on]);
}
