import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { FormField } from '../../shared/components/FormField';
import { HistoryMove } from '../../app/historyMove';
import { useTransitionNavigate } from '../../app/pageTransition';
import { ApiError } from '../../shared/api/http';
import { AuthButtonLabel } from './AuthButtonLabel';
import { authApi, type AfterEmail } from './api/authApi';
import { addressProblem, failureMessage } from './failure';
import { takeNotice } from './notice';
import { Or, ProviderButtons } from './ProviderButtons';
import {
  anyProvider,
  isSignInProvider,
  providerErrorMessage,
  type SignInProvider,
} from './providerSignIn';
import { SignInFrame } from './SignInFrame';
import { SignInGate } from './SignInGate';
import {
  lastTyped,
  readStep,
  rememberTyped,
  requestCode,
  type CodeStep,
  type SignInStep,
} from './steps';
import { TermsNote } from './TermsNote';
import { validateEmail } from './validation';

/**
 * The server cannot say what comes after an address: it was asked too often, or it is from before
 * the question (and before codes in e-mails).
 */
function cannotSay(failure: unknown): Partial<SignInStep> | null {
  if (!(failure instanceof ApiError)) return null;
  if (failure.status === 429) return { unsure: true };
  return [401, 403, 404, 405].includes(failure.status)
    ? { unsure: true, noCodes: true }
    : null;
}

/**
 * /login and /register: one screen for both, as in ChatGPT, Notion or Slack. Google, GitHub or an
 * e-mail address; after the address the site itself knows what comes next: the password, a new
 * account, or a code for an account without a password.
 */
export function AuthPage() {
  const location = useLocation();
  const open = useTransitionNavigate();
  const { returnTo, email: carried } = readStep(location);
  // Back from a provider: /login?provider=google&error=… (the backend keeps the way back).
  const query = new URLSearchParams(location.search);
  const provider = query.get('provider');
  const providerError = isSignInProvider(provider)
    ? providerErrorMessage(provider, query.get('error'))
    : '';
  // „Zmień” opens this page with the address as it was; the browser's Back brings the last one typed.
  const byHistory = useContext(HistoryMove);
  const [email, setEmail] = useState(() =>
    byHistory ? lastTyped() || carried : carried || lastTyped(),
  );
  const [invalid, setInvalid] = useState<string>();
  // Set by the first try to send: from then on the error follows what the person types.
  const [attempted, setAttempted] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<SignInProvider | null>(null);
  // A message left for this page (e.g. after deleting the account), shown once.
  const [notice] = useState(takeNotice);
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  const [refusals, setRefusals] = useState(0);
  useEffect(() => {
    if (refusals)
      form.current?.querySelector<HTMLInputElement>('[name=email]')?.focus();
  }, [refusals]);
  useEffect(() => {
    if (problem) result.current?.focus();
  }, [problem]);
  const leave = useCallback((to: SignInProvider | null) => {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setLeaving(to);
  }, []);

  /** Something about the address: said under its field, which takes the focus (not locked now). */
  function refuse(text: string) {
    setInvalid(text);
    setRefusals((count) => count + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || leaving) return;
    const address = email.trim();
    const wrong = validateEmail(address, true);
    setAttempted(true);
    setInvalid(wrong);
    setProblem('');
    if (wrong) {
      refuse(wrong);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setBusy(true);
    rememberTyped(address);
    const step: SignInStep = { returnTo, email: address };
    try {
      let next: AfterEmail = 'PASSWORD';
      let unsure: Partial<SignInStep> | null = null;
      try {
        next = await authApi.start(address, signal);
      } catch (failure) {
        unsure = cannotSay(failure);
        if (!unsure) throw failure;
      }
      if (signal.aborted) return;
      if (next === 'NO_PASSWORD') {
        // Made with Google, GitHub or a code: by e-mail it signs in with a code.
        const code = await requestCode(address, 'sign-in', () =>
          authApi.sendCode(address, signal),
        );
        if (signal.aborted) return;
        const codeStep: CodeStep = {
          ...step,
          code,
          signUp: false,
          ...(anyProvider && { other: 'providers' }),
        };
        open('/login/code', { state: codeStep }, 'page-transition-auth');
        return;
      }
      // The button waits until the next screen is there: one change.
      open(
        next === 'SIGN_UP' ? '/register/password' : '/login/password',
        { state: { ...step, ...unsure } },
        'page-transition-auth',
      );
    } catch (failure) {
      if (signal.aborted) return;
      request.current = null;
      setBusy(false);
      const about = addressProblem(failure);
      if (about) refuse(about);
      else setProblem(failureMessage(failure));
    }
  }

  return (
    <SignInGate returnTo={returnTo} busy={busy}>
      <SignInFrame title="Zaloguj się lub załóż konto" nav={<TermsNote />}>
        <p className="auth-lead">
          Z{'\u00a0'}kontem dołączysz do lobby i{'\u00a0'}utworzysz własne.
        </p>
        <div ref={result} tabIndex={-1} className="auth-result">
          {notice && <Alert title={notice} announce />}
          {providerError && !problem && (
            <Alert title={providerError} variant="error" announce />
          )}
          {problem && (
            <Alert title="Nie udało się przejść dalej" variant="error" announce>
              {problem}
            </Alert>
          )}
        </div>
        {anyProvider && (
          <div
            className="auth-methods"
            role="group"
            aria-label="Logowanie przez inne konto"
          >
            <ProviderButtons
              returnTo={returnTo}
              leaving={leaving}
              onLeave={leave}
            />
            <Or />
          </div>
        )}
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
            disabled={busy || leaving !== null}
            error={invalid}
            onChange={(event) => {
              setEmail(event.target.value);
              setInvalid(
                attempted ? validateEmail(event.target.value, true) : undefined,
              );
            }}
          />
          <Button type="submit" disabled={busy || leaving !== null}>
            <AuthButtonLabel busy={busy} busyLabel="Sprawdzanie…">
              Kontynuuj
            </AuthButtonLabel>
          </Button>
        </form>
      </SignInFrame>
    </SignInGate>
  );
}
