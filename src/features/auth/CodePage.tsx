import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { FormField } from '../../shared/components/FormField';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { ApiError } from '../../shared/api/http';
import { AuthButtonLabel } from './AuthButtonLabel';
import { authApi } from './api/authApi';
import { WaitWords } from './CheckInbox';
import { ChosenEmail } from './ChosenEmail';
import { failureMessage } from './failure';
import { OtherMode } from './OtherMode';
import { Or, ProviderButtons } from './ProviderButtons';
import type { SignInProvider } from './providerSignIn';
import { session } from './session';
import { SignInFrame } from './SignInFrame';
import { SignInGate } from './SignInGate';
import {
  newerCode,
  readCodeStep,
  readStep,
  type CodeStep,
  type SentCode,
} from './steps';
import { useCountdown } from './useCountdown';

const DIGITS = 6;
/** For a few seconds in place of "Wyślij ponownie za 58 s". */
const SENT_AGAIN = 'Wysłaliśmy nowy kod';
const SENT_AGAIN_MS = 3500;

/**
 * /login/code, "Sprawdź skrzynkę": the six digits from the e-mail finish signing up or sign in.
 * One field (as in ChatGPT): it takes a pasted code whole, and the phone offers the one from the
 * mail; the sixth digit sends it. What the screen needs stays in the history, so it is here again
 * when the phone reloads the page after a visit to the mail.
 */
export function CodePage() {
  const location = useLocation();
  const step = readCodeStep(location);
  if (!step) {
    const { returnTo, email } = readStep(location);
    return <Navigate to="/login" replace state={{ returnTo, email }} />;
  }
  return step.code.ticket ? (
    <EnterCode step={step} ticket={step.code.ticket} />
  ) : (
    <OpenLink step={step} />
  );
}

function EnterCode({ step, ticket }: { step: CodeStep; ticket: string }) {
  const { email, returnTo, code: sent, other } = step;
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const [problem, setProblem] = useState('');
  /** Too late even for another code: from the address again. */
  const [ended, setEnded] = useState(false);
  /** Nobody said the address has an account, and without one no code went. */
  const maybe = step.unsure === true && !step.signUp;
  const [busy, setBusy] = useState<'check' | 'send' | null>(null);
  const [leaving, setLeaving] = useState<SignInProvider | null>(null);
  const [sentAgain, setSentAgain] = useState(0);
  // The wait from the server's last "too soon", where it is not this page's own.
  const [held, setHeld] = useState({ since: 0, until: 0 });
  const until = Math.max(
    sent.sentAt + sent.resendAfterSeconds * 1000,
    held.until,
  );
  const left = useCountdown(until, held.since || sent.sentAt);
  const form = useRef<HTMLFormElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!sentAgain) return;
    const timer = window.setTimeout(() => setSentAgain(0), SENT_AGAIN_MS);
    return () => window.clearTimeout(timer);
  }, [sentAgain]);
  const leave = useCallback((to: SignInProvider | null) => setLeaving(to), []);

  function field() {
    return form.current?.querySelector<HTMLInputElement>('[name=code]');
  }

  async function check(digits: string) {
    if (request.current) return;
    if (digits.length !== DIGITS) {
      setInvalid(`Wpisz ${DIGITS} cyfr z wiadomości.`);
      field()?.focus();
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setInvalid(undefined);
    setProblem('');
    setBusy('check');
    try {
      const response = await authApi.enterCode(ticket, digits, signal);
      if (!signal.aborted) await session.login(response.accessToken, signal);
    } catch (failure) {
      if (signal.aborted) return;
      request.current = null;
      setBusy(null);
      const why = failure instanceof ApiError ? failure.code : '';
      if (why === 'EMAIL_CODE_WRONG' || why === 'EMAIL_CODE_ENDED') {
        setInvalid(
          why === 'EMAIL_CODE_WRONG'
            ? 'To nie jest ten kod. Sprawdź najnowszą wiadomość.'
            : 'Ten kod już nie działa. Wyślij nowy.',
        );
        field()?.focus();
        field()?.select();
      } else setProblem(failureMessage(failure));
    }
  }

  async function sendAgain() {
    if (request.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setProblem('');
    setBusy('send');
    try {
      const next = await authApi.sendCodeAgain(ticket, signal);
      if (signal.aborted) return;
      const newer: SentCode = {
        ticket: next.ticket,
        resendAfterSeconds: next.resendAfterSeconds,
        sentAt: Date.now(),
      };
      newerCode(email, newer);
      const state: CodeStep = { ...step, code: newer };
      // The same screen, with the new ticket in the history.
      void navigate('/login/code', { replace: true, state });
      setHeld({ since: 0, until: 0 });
      setSentAgain(Date.now());
      setCode('');
      setInvalid(undefined);
      field()?.focus();
    } catch (failure) {
      if (signal.aborted) return;
      if (
        failure instanceof ApiError &&
        failure.code === 'EMAIL_SENT_RECENTLY' &&
        failure.retryAfterMs
      )
        setHeld({
          since: Date.now(),
          until: Date.now() + failure.retryAfterMs,
        });
      else if (
        failure instanceof ApiError &&
        failure.code === 'EMAIL_CODE_ENDED'
      )
        setEnded(true);
      else setProblem(failureMessage(failure));
    }
    request.current = null;
    setBusy(null);
  }

  const locked = busy !== null || leaving !== null;
  return (
    <SignInGate returnTo={returnTo} busy={busy === 'check'}>
      <SignInFrame
        title="Sprawdź skrzynkę"
        nav={maybe ? <OtherMode register={false} step={step} /> : undefined}
      >
        <p className="auth-lead">
          {maybe
            ? 'Jeśli jest konto z tym adresem, wysłaliśmy na niego kod.'
            : 'Wpisz kod, który wysłaliśmy na ten adres.'}
        </p>
        <div className="auth-result">
          {ended && (
            <Alert title="Nie możemy wysłać kolejnego kodu" announce>
              <TransitionLink
                className="text-link"
                transition="page-transition-auth"
                to="/login"
                state={{ returnTo, email }}
              >
                Zacznij jeszcze raz
              </TransitionLink>
            </Alert>
          )}
          {problem && (
            <Alert title="Nie udało się" variant="error" announce>
              {problem}
            </Alert>
          )}
        </div>
        <form
          ref={form}
          className="auth-form"
          noValidate
          aria-busy={busy === 'check'}
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void check(code);
          }}
        >
          <ChosenEmail email={email} returnTo={returnTo} />
          <FormField
            className="auth-code"
            label="Kod"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            hint="Kod działa 10 minut. Sprawdź też folder Spam."
            data-first-field=""
            required
            value={code}
            // Not locked while it is checked: the phone's keyboard would close.
            readOnly={busy === 'check'}
            disabled={leaving !== null}
            error={invalid}
            onChange={(event) => {
              // "123 456", or the whole line of the e-mail: only the digits count.
              const digits = event.target.value
                .replace(/\D/g, '')
                .slice(0, DIGITS);
              setCode(digits);
              setInvalid(undefined);
              if (digits.length === DIGITS && digits !== code)
                void check(digits);
            }}
          />
          <Button type="submit" disabled={locked}>
            <AuthButtonLabel busy={busy === 'check'} busyLabel="Sprawdzanie…">
              Kontynuuj
            </AuthButtonLabel>
          </Button>
        </form>
        <div className="auth-resend">
          <button
            type="button"
            className="auth-resend-button"
            disabled={left > 0 || sentAgain > 0 || locked}
            onClick={() => void sendAgain()}
          >
            <AuthButtonLabel
              busy={busy === 'send'}
              swapKey={sentAgain ? 'again' : left > 0 ? 'wait' : 'ready'}
            >
              {sentAgain ? (
                SENT_AGAIN
              ) : left > 0 ? (
                <WaitWords left={left} />
              ) : (
                'Wyślij ponownie'
              )}
            </AuthButtonLabel>
          </button>
          <p className="sr-only" role="status">
            {sentAgain ? SENT_AGAIN : ''}
          </p>
        </div>
        {other && (
          <div className="auth-other">
            <Or />
            {other === 'password' ? (
              <TransitionLink
                className="codelobby-button auth-outline-button"
                transition="page-transition-auth"
                to={step.signUp ? '/register/password' : '/login/password'}
                state={{
                  returnTo,
                  email,
                  ...(step.unsure && { unsure: true }),
                }}
              >
                Użyj hasła
              </TransitionLink>
            ) : (
              <ProviderButtons
                returnTo={returnTo}
                leaving={leaving}
                locked={busy !== null}
                onLeave={leave}
              />
            )}
          </div>
        )}
      </SignInFrame>
    </SignInGate>
  );
}

/** A server from before there were codes sent a link: it opens the account by itself. */
function OpenLink({ step }: { step: CodeStep }) {
  return (
    <SignInGate returnTo={step.returnTo} busy={false}>
      <SignInFrame title="Sprawdź skrzynkę">
        <p className="auth-lead">
          Kliknij link, który wysłaliśmy na ten adres, żeby dokończyć zakładanie
          konta.
        </p>
        <div className="auth-form">
          <ChosenEmail email={step.email} returnTo={step.returnTo} />
        </div>
        <p className="auth-note">
          Link działa 24 godziny. Sprawdź też folder Spam.
        </p>
      </SignInFrame>
    </SignInGate>
  );
}
