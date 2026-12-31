import { useEffect, useRef, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ApiError, noAnswer } from '../../shared/api/http';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { FormField } from '../../shared/components/FormField';
import { TransitionLink } from '../../shared/components/TransitionLink';
import {
  isPlainClick,
  transitionStep,
  useTransitionNavigate,
} from '../../app/pageTransition';
import { AuthButtonLabel } from './AuthButtonLabel';
import { authApi } from './api/authApi';
import { CheckInbox, WaitWords } from './CheckInbox';
import { addressProblem } from './failure';
import { SignedIn } from './SignedIn';
import { QuietWait, Waiting } from './Waiting';
import { useSlow } from './useSlow';
import { startAddressWait, useAddressWait } from './addressWait';
import { useCountdown } from './useCountdown';
import { SignInFrame } from './SignInFrame';
import { later, nextMessage } from './later';
import { PasswordToggle } from './PasswordToggle';
import { accountReturnPath } from './returnPath';
import { session } from './session';
import { readStep, type SignInStep } from './steps';
import { validateEmail, validatePassword } from './validation';

function failureText(failure: unknown) {
  if (failure instanceof ApiError) {
    if (failure.code === 'EMAIL_LINK_INVALID')
      return 'Link wygasł albo został już użyty.';
    if (failure.code === 'EMAIL_ALREADY_EXISTS')
      return 'Ten adres e-mail jest już używany przez inne konto.';
    if (
      failure.status >= 500 ||
      failure.code === 'NETWORK_ERROR' ||
      failure.code === 'TIMEOUT'
    )
      return 'Nie można połączyć się z serwerem. Spróbuj ponownie za chwilę.';
    if (failure.code === 'EMAIL_DAILY_LIMIT')
      return `Na ten adres wysłaliśmy już dużo wiadomości. ${nextMessage(failure.retryAfterMs)}`;
    if (failure.status === 429)
      return `Za dużo prób w krótkim czasie. Spróbuj ponownie ${later(failure.retryAfterMs)}.`;
  }
  return 'Nie udało się. Spróbuj ponownie.';
}

/** The server did not answer (or could not): it says nothing about the link itself. */
function unreachable(failure: unknown) {
  return (
    failure instanceof ApiError &&
    (failure.status >= 500 ||
      failure.status === 429 ||
      failure.code === 'NETWORK_ERROR' ||
      failure.code === 'TIMEOUT')
  );
}

/**
 * Signs in once the server has taken the link. When only the profile does not come, the link did
 * its work all the same: SignedIn then offers to ask again.
 */
async function signIn(token: string, signal?: AbortSignal) {
  try {
    await session.login(token, signal);
  } catch (failure) {
    if (session.getSnapshot().status !== 'unavailable') throw failure;
  }
}

/**
 * One exchange per link: a link works once, and in development React runs the effect twice.
 * The promise ends with the session signed in and gives where to go.
 */
const confirmations = new Map<string, Promise<string>>();

function confirmOnce(token: string) {
  let pending = confirmations.get(token);
  if (!pending) {
    pending = authApi.verifyEmail(token).then(async (response) => {
      await signIn(response.accessToken);
      return accountReturnPath(response.returnTo) ?? '/lobbies';
    });
    pending
      .finally(() => {
        setTimeout(() => confirmations.delete(token), 1000);
      })
      .catch(() => {});
    confirmations.set(token, pending);
  }
  return pending;
}

/** /verify-email?token=…: the link from the e-mail confirming the account's (new) address. */
export function VerifyEmailPage() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('token');
  const [result, setResult] = useState<
    | { returnTo: string }
    | { problem: string; again: boolean; expired: boolean }
    | null
  >(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;
    confirmOnce(token).then(
      (returnTo) => active && setResult({ returnTo }),
      (failure) =>
        active &&
        transitionStep(() =>
          setResult({
            problem: failureText(failure),
            again: unreachable(failure),
            expired:
              failure instanceof ApiError &&
              failure.code === 'EMAIL_LINK_INVALID',
          }),
        ),
    );
    return () => {
      active = false;
    };
  }, [token, attempt]);

  const signedIn = result && 'returnTo' in result ? result : null;
  const failed = result && 'problem' in result ? result : null;
  const slow = useSlow(!result);
  // On screen for good once it had something to say („Spróbuj ponownie” waits on the same panel).
  const [said, setSaid] = useState(false);
  if (failed && !said) setSaid(true);

  if (!token) return <Navigate to="/login" replace />;
  const panel = (
    <SignInFrame
      title={
        !failed
          ? 'Potwierdzamy adres'
          : failed.expired
            ? 'Ten link już nie działa'
            : 'Nie udało się potwierdzić adresu'
      }
      step={failed ? 'problem' : 'working'}
    >
      {failed?.again ? (
        <>
          <p className="auth-lead" role="alert">
            {failed.problem}
          </p>
          <div className="logout-actions">
            <Button
              onClick={() => {
                confirmations.delete(token);
                transitionStep(() => {
                  setResult(null);
                  setAttempt(attempt + 1);
                });
              }}
            >
              Spróbuj ponownie
            </Button>
          </div>
        </>
      ) : failed ? (
        <>
          <p className="auth-lead" role="alert">
            {failed.problem}
            {failed.expired && (
              <>
                {' '}
                Jeśli adres konta jest już zmieniony, zaloguj się nowym. Jeśli
                nie, zaloguj się dotychczasowym i{'\u00a0'}poproś o{'\u00a0'}
                zmianę jeszcze raz w{'\u00a0'}profilu.
              </>
            )}
          </p>
          <div className="logout-actions">
            <TransitionLink
              className="codelobby-button button--primary"
              transition="page-transition-auth"
              to="/login"
            >
              Zaloguj się
            </TransitionLink>
          </div>
        </>
      ) : (
        <Waiting>To potrwa chwilę…</Waiting>
      )}
    </SignInFrame>
  );
  return (
    <>
      {signedIn && <SignedIn returnTo={signedIn.returnTo} leaving />}
      {slow || said ? panel : <QuietWait>Potwierdzamy adres…</QuietWait>}
    </>
  );
}

/**
 * /reset-password: asking for a link to set a new password ("Nie pamiętasz hasła?"), and with
 * ?token=… from that link, setting it.
 */
export function ResetPasswordPage() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('token');
  return token ? (
    <NewPassword key={token} token={token} />
  ) : (
    <ForgotPassword step={readStep(location)} />
  );
}

/**
 * Where the focus goes when the form is not taken (as on the password screen): to the field a
 * value was refused in, or to the message. The button and the fields locked meanwhile lost it.
 */
function useRefusalFocus(
  form: RefObject<HTMLFormElement | null>,
  problem: string,
) {
  const result = useRef<HTMLDivElement>(null);
  const [refusals, setRefusals] = useState(0);
  useEffect(() => {
    if (refusals) form.current?.querySelector('input')?.focus();
  }, [form, refusals]);
  useEffect(() => {
    if (problem) result.current?.focus();
  }, [problem]);
  return { result, refused: () => setRefusals((count) => count + 1) };
}

/** `step`: what the password screen it was opened from knew, for the way back there. */
function ForgotPassword({ step }: { step: SignInStep }) {
  const [email, setEmail] = useState(step.email);
  const [error, setError] = useState('');
  // Set by the first try to send: from then on the error follows what the person types.
  const [attempted, setAttempted] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  // Where the link went ("Sprawdź skrzynkę"), and when it last went again from that screen.
  const [sent, setSent] = useState<{ email: string } | null>(null);
  const [sentAgainAt, setSentAgainAt] = useState(0);
  // The wait belongs to the address (addressWait): the one typed in the form, and the one the
  // link went to. The same address after "Zmień" or coming back from logging in waits on.
  const typedWait = useAddressWait(email);
  const typedLeft = useCountdown(typedWait?.until ?? 0, typedWait?.since ?? 0);
  const sentWait = useAddressWait(sent?.email ?? '');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const form = useRef<HTMLFormElement>(null);
  const { result, refused } = useRefusalFocus(form, problem);
  // Set by "Zmień": once the form is back, the address field takes the focus.
  const returning = useRef(false);
  useEffect(() => {
    if (sent || !returning.current) return;
    returning.current = false;
    form.current
      ?.querySelector<HTMLInputElement>('[name=email]')
      ?.focus({ preventScroll: true });
  }, [sent]);

  async function send(address: string) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setProblem('');
    // From "Sprawdź skrzynkę" ("Wyślij ponownie"): the same screen, only the button and a note change.
    const again = sent !== null;
    const settle = () => {
      request.current = null;
      setBusy(false);
    };
    try {
      const response = await authApi.forgotPassword(
        address,
        controller.signal,
        step.returnTo,
      );
      if (controller.signal.aborted) return;
      // The button stays "Wysyłanie…" (and locked) until the next step is on screen: one change.
      const done = () => {
        settle();
        startAddressWait(address, response.resendAfterSeconds);
        if (again) setSentAgainAt(Date.now());
        else setSent({ email: address });
      };
      if (again) done();
      else transitionStep(done);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const waitMs =
        failure instanceof ApiError ? failure.retryAfterMs : undefined;
      // A link went to this address a moment ago (from another tab, or before the page was
      // reloaded): the server holds it for the rest of the minute. Not an error: the screen
      // shows where the link went and how long until another may go.
      if (
        failure instanceof ApiError &&
        failure.code === 'EMAIL_SENT_RECENTLY' &&
        waitMs
      ) {
        const wait = () => {
          settle();
          startAddressWait(address, Math.ceil(waitMs / 1000));
          if (!again) setSent({ email: address });
        };
        if (again) wait();
        else transitionStep(wait);
        return;
      }
      // Ten a day to one address: it waits as long as the server said.
      if (
        failure instanceof ApiError &&
        failure.code === 'EMAIL_DAILY_LIMIT' &&
        waitMs
      )
        startAddressWait(address, Math.ceil(waitMs / 1000));
      settle();
      // About the address itself: said at its field, while there is one (not at „Sprawdź skrzynkę”).
      const about = again ? undefined : addressProblem(failure);
      if (about) {
        setError(about);
        refused();
        return;
      }
      setProblem(failureText(failure));
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The address still waits (its button says how long): nothing goes.
    if (typedLeft > 0) return;
    const address = email.trim();
    setAttempted(true);
    const invalid = validateEmail(address);
    if (invalid) {
      setError(invalid);
      refused();
      return;
    }
    setError('');
    void send(address);
  }

  return (
    <SignInFrame
      title={sent ? 'Sprawdź skrzynkę' : 'Nie pamiętasz hasła?'}
      step={sent ? 'sent' : 'form'}
      nav={
        // Back to the password it was asked from; with another address, from the start.
        <TransitionLink
          className="text-link auth-back-link"
          transition="page-transition-auth"
          to={
            step.email && email.trim() === step.email
              ? '/login/password'
              : '/login'
          }
          state={{ ...step, email: email.trim() }}
        >
          Wróć do logowania
        </TransitionLink>
      }
    >
      {sent ? (
        <CheckInbox
          email={sent.email}
          onChange={() =>
            transitionStep(() => {
              returning.current = true;
              setSent(null);
              setProblem('');
            })
          }
          waitUntil={sentWait?.until ?? 0}
          waitSince={sentWait?.since ?? 0}
          sentAgainAt={sentAgainAt}
          resending={busy}
          problem={problem}
          onResend={() => void send(sent.email)}
        />
      ) : (
        <>
          <p className="auth-lead">
            {/* "a" stays with the next word: no lone letter at a line's end. */}
            Podaj adres e-mail, a{'\u00a0'}wyślemy Ci link do ustawienia nowego
            hasła.
          </p>
          <div ref={result} className="auth-result" tabIndex={-1}>
            {problem && (
              <Alert
                title="Nie udało się wysłać linku"
                variant="error"
                announce
              >
                {problem}
              </Alert>
            )}
          </div>
          <form
            ref={form}
            className="auth-form"
            onSubmit={submit}
            noValidate
            aria-busy={busy}
          >
            <FormField
              label="E-mail"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nazwa@example.com"
              required
              value={email}
              disabled={busy}
              error={error || undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(
                  attempted ? (validateEmail(event.target.value) ?? '') : '',
                );
              }}
            />
            {/*
             * An address a link went to a moment ago waits for the rest of its minute, here as on
             * "Sprawdź skrzynkę"; another address may go at once.
             */}
            <Button
              type="submit"
              className="auth-wait-button"
              data-waiting={typedLeft > 0 || undefined}
              disabled={busy || typedLeft > 0}
            >
              <AuthButtonLabel
                busy={busy}
                swapKey={typedLeft > 0 ? 'wait' : 'idle'}
              >
                {typedLeft > 0 ? <WaitWords left={typedLeft} /> : 'Wyślij link'}
              </AuthButtonLabel>
            </Button>
          </form>
        </>
      )}
    </SignInFrame>
  );
}

function NewPassword({ token }: { token: string }) {
  const open = useTransitionNavigate();
  /** A try that got no answer: the link may be used and the password set. */
  const unanswered = useRef(false);
  const [maybeSet, setMaybeSet] = useState(false);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  // Set by the first try to send: from then on the error follows what the person types.
  const [attempted, setAttempted] = useState(false);
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  /** The new password is set: where to go now. */
  const [done, setDone] = useState<string | null>(null);
  const busy = sending || done !== null;
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const form = useRef<HTMLFormElement>(null);
  const { result, refused } = useRefusalFocus(form, problem);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const invalid = validatePassword(password, true);
    setAttempted(true);
    setError(invalid ?? '');
    setProblem('');
    if (invalid) {
      refused();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setSending(true);
    try {
      const response = await authApi.resetPassword(
        token,
        password,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setPassword('');
      await signIn(response.accessToken, controller.signal);
      // The way on (SignedIn) takes the place of the used link's address in the history.
      setDone(accountReturnPath(response.returnTo) ?? '/lobbies');
    } catch (failure) {
      if (!controller.signal.aborted) {
        const used =
          failure instanceof ApiError && failure.code === 'EMAIL_LINK_INVALID';
        if (noAnswer(failure)) unanswered.current = true;
        setMaybeSet(used && unanswered.current);
        setProblem(failureText(failure));
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setSending(false);
      }
    }
  }

  const panel = (
    <SignInFrame title="Ustaw nowe hasło">
      <p className="auth-lead">Po zapisaniu od razu Cię zalogujemy.</p>
      <div ref={result} className="auth-result" tabIndex={-1}>
        {problem && (
          <Alert
            title={
              maybeSet ? 'Hasło mogło już zostać zmienione' : 'Nie udało się'
            }
            variant="error"
            announce
          >
            {maybeSet ? (
              <>
                Poprzednia próba mogła się udać, choć odpowiedź nie dotarła.{' '}
                <TransitionLink className="text-link" to="/login" replace>
                  Zaloguj się nowym hasłem
                </TransitionLink>{' '}
                albo{' '}
              </>
            ) : (
              `${problem} `
            )}
            {/* The same address without the code: for a TransitionLink the page already open. */}
            <Link
              className="text-link"
              to="/reset-password"
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                open('/reset-password', undefined, 'page-transition-auth');
              }}
            >
              {maybeSet ? 'wyślij nowy link' : 'Wyślij nowy link'}
            </Link>
          </Alert>
        )}
      </div>
      <form
        ref={form}
        className="auth-form"
        onSubmit={submit}
        noValidate
        aria-busy={busy}
      >
        <FormField
          label="Nowe hasło"
          name="password"
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="new-password"
          required
          value={password}
          disabled={busy}
          error={error || undefined}
          hint="Min. 8 znaków"
          hintBesideLabel
          onChange={(event) => {
            setPassword(event.target.value);
            setError(
              attempted
                ? (validatePassword(event.target.value, true) ?? '')
                : '',
            );
          }}
          inputAction={
            <PasswordToggle
              visible={visible}
              disabled={busy}
              onToggle={() => setVisible(!visible)}
            />
          }
        />
        <Button type="submit" disabled={busy}>
          <AuthButtonLabel busy={busy} busyLabel="Zapisywanie…">
            Ustaw hasło i zaloguj się
          </AuthButtonLabel>
        </Button>
      </form>
    </SignInFrame>
  );
  return (
    <>
      {done !== null && <SignedIn returnTo={done} leaving />}
      {panel}
    </>
  );
}
