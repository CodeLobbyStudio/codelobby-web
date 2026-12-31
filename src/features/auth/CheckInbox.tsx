import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { SwapText } from '../../shared/components/SwapText';
import { AuthButtonLabel } from './AuthButtonLabel';
import { ChosenEmail } from './ChosenEmail';
import { useCountdown } from './useCountdown';

/** How long the link works (the server's AccountEmails: RESET_TIME). */
const VALID_FOR = 'Link działa godzinę. Sprawdź też folder Spam.';
/**
 * For a few seconds after the link went again, in place of how long it works (one line, so
 * nothing moves). It still does not say whether the account exists.
 */
const SENT_AGAIN = 'Jeśli konto istnieje, wysłaliśmy nowy link.';
const SENT_AGAIN_MS = 4000;

/**
 * "Wyślij ponownie za 42 s": how long until the next link may go, as one line of text with plain
 * spaces between its words (a long wait, a server's limit, in minutes or hours). The number is as
 * wide as its digits, all of one width (styles.css: .auth-countdown).
 */
export function WaitWords({ left }: { left: number }) {
  const [amount, unit] =
    left < 100
      ? [String(left), 's']
      : left < 100 * 60
        ? [String(Math.ceil(left / 60)), 'min']
        : [String(Math.ceil(left / 3600)), 'godz.'];
  return (
    <span className="auth-wait-words">
      Wyślij ponownie za{' '}
      <span
        className="auth-countdown"
        style={{ '--digits': amount.length } as CSSProperties}
      >
        {amount}
      </span>{' '}
      {unit}
    </span>
  );
}

/**
 * "Sprawdź skrzynkę" (the screen's title): a link to set a new password went to the address. The
 * words, the address with "Zmień", how long the link works, and the button to send it again once
 * a minute passed. It never says whether the account exists.
 */
export function CheckInbox({
  email,
  onChange,
  waitUntil,
  waitSince,
  sentAgainAt,
  resending,
  problem,
  onResend,
}: {
  email: string;
  /** "Zmień": back to the form with the address. */
  onChange: () => void;
  /** When the address's wait for the next link ends, and when it began (ms; 0: no wait). */
  waitUntil: number;
  waitSince: number;
  /** When a link last went again from this screen (a short note says so); 0: not yet. */
  sentAgainAt: number;
  resending: boolean;
  problem: string;
  onResend: () => void;
}) {
  const left = useCountdown(waitUntil, waitSince);
  // A new sentAgainAt is a link sent again: say so for a moment.
  const [shownSentAgainAt, setShownSentAgainAt] = useState(sentAgainAt);
  const [sentAgain, setSentAgain] = useState(false);
  if (sentAgainAt !== shownSentAgainAt) {
    setShownSentAgainAt(sentAgainAt);
    setSentAgain(sentAgainAt > 0);
  }
  useEffect(() => {
    if (!sentAgain) return;
    const timer = window.setTimeout(() => setSentAgain(false), SENT_AGAIN_MS);
    return () => window.clearTimeout(timer);
  }, [sentAgain, shownSentAgainAt]);
  // The form's button that sent the link is gone: focus (and a screen reader) go to the message.
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => message.current?.focus({ preventScroll: true }), []);
  return (
    <div className="auth-inbox">
      <div ref={message} tabIndex={-1} className="auth-inbox-message">
        <p className="auth-lead">
          Jeśli konto z{'\u00a0'}tym adresem istnieje, wysłaliśmy na niego link
          do nowego hasła.
        </p>
      </div>
      <div className="auth-form">
        <ChosenEmail email={email} onChange={onChange} />
      </div>
      <div className="auth-inbox-hint">
        <p>
          <SwapText swapKey={sentAgain ? 'again' : 'valid'}>
            {sentAgain ? SENT_AGAIN : VALID_FOR}
          </SwapText>
        </p>
      </div>
      {/* Read out once by screen readers (the seconds on the button are not). */}
      <p className="sr-only" role="status">
        {sentAgain ? SENT_AGAIN : ''}
      </p>
      <div className="auth-result">
        {problem && (
          <Alert title="Nie udało się wysłać linku" variant="error" announce>
            {problem}
          </Alert>
        )}
      </div>
      <Button
        className="auth-wait-button"
        data-waiting={left > 0 || undefined}
        disabled={left > 0 || resending}
        onClick={onResend}
      >
        {/*
         * Only the words change: the seconds go by inside one layer (nothing fades each second);
         * "Wyślij ponownie", "Wysyłanie…" and the waiting cross-fade into one another.
         */}
        <AuthButtonLabel busy={resending} swapKey={left > 0 ? 'wait' : 'ready'}>
          {left > 0 ? <WaitWords left={left} /> : 'Wyślij ponownie'}
        </AuthButtonLabel>
      </Button>
    </div>
  );
}
