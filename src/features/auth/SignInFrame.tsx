import { useLayoutEffect, useState } from 'react';
import type { ComponentProps } from 'react';
import { RootMark } from '../../app/RootMark';
import { AuthFrame } from './AuthFrame';
import { forgetPanel, panelKept, sheetLate } from './sheet';

/** Sign-in screens in the document now: on the way between two of them, one before the new. */
let onScreen = 0;

/**
 * The screens before one is signed in (logowanie, rejestracja, hasło, links from e-mails), on the
 * same white panel as „Wylogować się?” and the profile's operations (sheet.css). Coming from any
 * other page it unfolds from the top. Between two of these screens it stays, and only its height
 * and what is on it change (styles.css, page-transition-auth).
 */
export function SignInFrame(
  props: Omit<ComponentProps<typeof AuthFrame>, 'mark' | 'settled'>,
) {
  const [settled] = useState(() => onScreen > 0 || panelKept());
  const [late] = useState(sheetLate);
  useLayoutEffect(() => {
    onScreen += 1;
    forgetPanel();
    return () => {
      onScreen -= 1;
    };
  }, []);
  return (
    <div className="sign-in-screen account-sheet" data-late={late}>
      <RootMark has="account-sheet" />
      <AuthFrame {...props} settled={settled} />
    </div>
  );
}
