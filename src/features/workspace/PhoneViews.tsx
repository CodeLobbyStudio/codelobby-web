import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { phoneViews, type PhoneView } from './phoneLayout';
import './phone-workspace.css';

/**
 * On a phone the workspace's cards do not stand one under another on a long page: each fills the screen, one tap
 * away from the other two, and only it scrolls. All of them stay laid out underneath, so the code keeps its place,
 * its caret and what was typed, and nothing is worked out anew as they change.
 */
export function PhoneViews({
  view,
  names,
  onPick,
}: {
  view: PhoneView;
  names: Record<PhoneView, ReactNode>;
  onPick: (view: PhoneView) => void;
}) {
  return (
    <div
      className="workspace-views"
      role="group"
      aria-label="Widok"
      style={{ '--at': phoneViews.indexOf(view) } as CSSProperties}
    >
      <span className="workspace-views-thumb" aria-hidden="true" />
      {phoneViews.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={one === view}
          onClick={() => onPick(one)}
        >
          {names[one]}
        </button>
      ))}
    </div>
  );
}

const hintKey = 'codelobby.turn-hint';
/** What an upright phone shows of a line of code. */
const uprightSigns = 48;

function told() {
  try {
    return localStorage.getItem(hintKey) !== null;
  } catch {
    return true;
  }
}

/**
 * Said once, over the code, where some line of it does not fit an upright phone: turned on its side it does. The phone
 * works either way and is never made to be turned.
 */
export function TurnHint({ code }: { code?: string }) {
  const [shown, setShown] = useState(
    () =>
      !told() &&
      window.matchMedia?.('(pointer: coarse) and (orientation: portrait)')
        ?.matches === true &&
      !!code?.split('\n').some((line) => line.trimEnd().length > uprightSigns),
  );
  useEffect(() => {
    if (!shown) return;
    try {
      localStorage.setItem(hintKey, '1');
    } catch {
      // Without storage it is said again on the next visit.
    }
    const later = setTimeout(() => setShown(false), 6000);
    // Somebody has begun to write: it would lie on the keys over the keyboard.
    const writing = ({ target }: FocusEvent) => {
      if (target instanceof Element && target.closest('.workspace-editor'))
        setShown(false);
    };
    document.addEventListener('focusin', writing);
    return () => {
      clearTimeout(later);
      document.removeEventListener('focusin', writing);
    };
  }, [shown]);
  if (!shown) return null;
  return (
    <p className="workspace-turn-hint" role="status">
      Obróć telefon, a zmieszczą się całe linie kodu.
    </p>
  );
}
