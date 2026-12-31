import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate } from 'react-router-dom';
import { canGoDark } from '../../app/dark';
import { canAnimate } from '../../app/pageTransition';
import { avatarTones } from '../../shared/avatar';
import { Avatar } from '../../shared/components/Avatar';
import { Button } from '../../shared/components/Button';
import { AuthButtonLabel } from './AuthButtonLabel';
import { EmailAddress } from './EmailAddress';
import { SessionRecovery } from './SessionRecovery';
import { SessionPending } from './SessionPending';
import { useSession } from './session';
import { foldSheet, sheetLate } from './sheet';
import { RootMark } from '../../app/RootMark';
import './logout.css';

/** How long the button's words take to become the spinner (.swap-text-layer--in, styles.css). */
const BUSY_SHOWN_MS = 180;

/**
 * "Wylogować się?": a screen of the sign-in family (no header, in the middle), on a white panel in
 * the profile's colours that unfolds from the top (logout.css): the person's circle, the question,
 * whose account it is and the two buttons, as apps ask it. Coming here signs nobody out;
 * only "Wyloguj się" does. "Anuluj" (or Escape) folds the panel back and returns. Either way is
 * taken once, however many clicks.
 */
export function LogoutPage({
  onConfirm,
  onCancel,
}: {
  /** Signs out and goes home (SiteShell). */
  onConfirm: () => void;
  /** Back to where "Wyloguj się" was pressed. */
  onCancel: () => void;
}) {
  const sessionState = useSession();
  const [leaving, setLeaving] = useState(false);
  const [late] = useState(sheetLate);
  const decided = useRef(false);
  const signedIn = sessionState.status === 'authenticated';

  function cancel() {
    if (decided.current) return;
    decided.current = true;
    foldSheet(onCancel);
  }
  function confirm() {
    if (decided.current) return;
    decided.current = true;
    flushSync(() => setLeaving(true));
    // The words turn into the spinner and "Wylogowywanie…" first; then the way home fades from
    // that picture. Where nothing fades (reduced motion), home comes at once.
    if (canAnimate() || canGoDark())
      window.setTimeout(() => foldSheet(onConfirm), BUSY_SHOWN_MS);
    else onConfirm();
  }

  // Escape is "Anuluj", as it was when this question was a dialog.
  const cancelRef = useRef(cancel);
  useEffect(() => {
    cancelRef.current = cancel;
  });
  useEffect(() => {
    if (!signedIn) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      cancelRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [signedIn]);

  if (sessionState.status !== 'authenticated') {
    // Signed out already (e.g. in another tab): nothing to ask.
    if (sessionState.status === 'anonymous') return <Navigate to="/" replace />;
    if (sessionState.status === 'unavailable') return <SessionRecovery />;
    // As on "Logowanie": a quiet screen while a saved session is restored.
    return <SessionPending layout="auth" />;
  }

  const { user } = sessionState;
  const name = [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  return (
    <div className="logout-screen account-sheet" data-late={late}>
      <RootMark has="account-sheet" />
      <section
        className="auth-layout content-width"
        aria-labelledby="logout-title"
      >
        <div className="auth-panel logout-panel">
          <Avatar
            className="logout-account-avatar account-avatar"
            name={name || user.email}
            tone={avatarTones[user.id % avatarTones.length]}
          />
          <h1 id="logout-title" className="logout-title">
            Wylogować się?
          </h1>
          <p className="account-who">
            <span className="sr-only">Zalogowano jako </span>
            {name && (
              <span className="account-who-name" title={name}>
                {name}
              </span>
            )}{' '}
            <span className="account-who-email">
              <EmailAddress address={user.email} />
            </span>
          </p>
          <div className="logout-actions">
            <Button disabled={leaving} onClick={confirm}>
              <AuthButtonLabel busy={leaving} busyLabel="Wylogowywanie…">
                Wyloguj się
              </AuthButtonLabel>
            </Button>
            <Button
              variant="secondary"
              className="auth-outline-button"
              disabled={leaving}
              onClick={cancel}
            >
              Anuluj
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
