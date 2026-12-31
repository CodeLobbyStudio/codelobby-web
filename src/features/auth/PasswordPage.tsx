import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { FormField } from '../../shared/components/FormField';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { useTransitionNavigate } from '../../app/pageTransition';
import { ApiError } from '../../shared/api/http';
import { AuthButtonLabel } from './AuthButtonLabel';
import { authApi } from './api/authApi';
import { ChosenEmail } from './ChosenEmail';
import { failureMessage } from './failure';
import { OtherMode } from './OtherMode';
import { PasswordToggle } from './PasswordToggle';
import { Or } from './ProviderButtons';
import { session } from './session';
import { SignInFrame } from './SignInFrame';
import { SignInGate } from './SignInGate';
import { readStep, requestCode, type CodeStep } from './steps';
import { TermsNote } from './TermsNote';
import { validatePassword } from './validation';

/** What the screen is waiting for: the form, or the code asked for instead of a password. */
type Waiting = 'form' | 'code' | null;

/**
 * After the address: /login/password for an account that has one ("Podaj hasło"), and
 * /register/password for a new account ("Utwórz hasło"). Both also go on without a password, with
 * a code from an e-mail.
 */
export function PasswordPage({ mode }: { mode: 'login' | 'register' }) {
  const register = mode === 'register';
  const location = useLocation();
  const open = useTransitionNavigate();
  const step = readStep(location);
  const { email, returnTo, unsure, noCodes } = step;
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [invalid, setInvalid] = useState<string>();
  // Set by the first try to send: from then on the error follows what the person types.
  const [attempted, setAttempted] = useState(false);
  const [problem, setProblem] = useState<{ title: string; text: string }>();
  /** The address has an account after all: this form is for a new one. */
  const [taken, setTaken] = useState(false);
  const [waiting, setWaiting] = useState<Waiting>(null);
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
      form.current?.querySelector<HTMLInputElement>('[name=password]')?.focus();
  }, [refusals]);
  useEffect(() => {
    if (problem || taken) result.current?.focus();
  }, [problem, taken]);

  /** Something about the password: said under its field, which takes the focus (not locked now). */
  function refuse(text: string) {
    setInvalid(text);
    setRefusals((count) => count + 1);
  }

  /** One request at a time; `run` ends on another screen, or throws why it could not. */
  async function send(
    what: Exclude<Waiting, null>,
    title: string,
    run: (signal: AbortSignal) => Promise<void>,
  ) {
    if (request.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setProblem(undefined);
    setTaken(false);
    setWaiting(what);
    try {
      await run(signal);
    } catch (failure) {
      if (signal.aborted) return;
      request.current = null;
      setWaiting(null);
      const code = failure instanceof ApiError ? failure.code : '';
      if (code === 'INVALID_CREDENTIALS') {
        refuse(
          unsure
            ? 'Nieprawidłowy adres e-mail lub hasło.'
            : 'Nieprawidłowe hasło.',
        );
      } else if (code === 'EMAIL_ALREADY_EXISTS') setTaken(true);
      else setProblem({ title, text: failureMessage(failure) });
    }
  }

  /** Makes the account (again, when nobody confirmed it yet): a code goes to the address. */
  async function signUp(
    signal: AbortSignal,
    withPassword: boolean,
    acceptTerms: boolean,
  ) {
    const code = await requestCode(
      email,
      { signUp: withPassword ? password : null },
      () =>
        authApi.register(
          {
            email,
            ...(withPassword && { password }),
            returnTo,
            ...(acceptTerms && { acceptTerms }),
          },
          signal,
        ),
    );
    if (!signal.aborted)
      openCode({
        ...step,
        code,
        signUp: true,
        ...(!withPassword && { other: 'password' }),
      });
  }

  function openCode(state: CodeStep) {
    open('/login/code', { state }, 'page-transition-auth');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const wrong = validatePassword(password, register);
    setAttempted(true);
    setInvalid(wrong);
    if (wrong) {
      refuse(wrong);
      return;
    }
    void send(
      'form',
      register ? 'Nie udało się założyć konta' : 'Nie udało się zalogować',
      async (signal) => {
        if (register) return signUp(signal, true, true);
        try {
          const response = await authApi.login({ email, password }, signal);
          if (!signal.aborted)
            await session.login(response.accessToken, signal);
        } catch (failure) {
          // The right password, but the address was never confirmed: a new code, at once.
          if (
            failure instanceof ApiError &&
            failure.code === 'EMAIL_NOT_VERIFIED'
          )
            return signUp(signal, true, false);
          throw failure;
        }
      },
    );
  }

  /** "Zaloguj się kodem z e-maila", "Załóż konto kodem z e-maila". */
  function askForCode() {
    void send('code', 'Nie udało się wysłać kodu', async (signal) => {
      if (register) return signUp(signal, false, true);
      const code = await requestCode(email, 'sign-in', () =>
        authApi.sendCode(email, signal),
      );
      if (!signal.aborted)
        openCode({ ...step, code, signUp: false, other: 'password' });
    });
  }

  // Opened without the address (typed in, or an old link): it starts with it.
  if (!email) return <Navigate to="/login" replace state={{ returnTo }} />;

  return (
    <SignInGate returnTo={returnTo} busy={waiting === 'form'}>
      <SignInFrame
        title={register ? 'Utwórz hasło' : 'Podaj hasło'}
        nav={
          register || unsure ? (
            <>
              {unsure && <OtherMode register={register} step={step} />}
              {register && <TermsNote />}
            </>
          ) : undefined
        }
      >
        {register && (
          <p className="auth-lead">
            Potem potwierdzisz adres {noCodes ? 'linkiem' : 'kodem'} z{'\u00a0'}
            e-maila.
          </p>
        )}
        <div ref={result} tabIndex={-1} className="auth-result">
          {taken && (
            <Alert title="Ten adres e-mail ma już konto" announce>
              <TransitionLink
                className="text-link"
                transition="page-transition-auth"
                to="/login/password"
                state={{ ...step }}
              >
                Zaloguj się
              </TransitionLink>
            </Alert>
          )}
          {problem && (
            <Alert title={problem.title} variant="error" announce>
              {problem.text}
            </Alert>
          )}
        </div>
        <form
          ref={form}
          className="auth-form"
          onSubmit={submit}
          noValidate
          aria-busy={waiting === 'form'}
        >
          <ChosenEmail email={email} returnTo={returnTo} />
          <FormField
            label="Hasło"
            name="password"
            type={visible ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete={register ? 'new-password' : 'current-password'}
            data-first-field=""
            required
            value={password}
            disabled={waiting !== null}
            error={invalid}
            {...(register
              ? { hint: 'Min. 8 znaków', hintBesideLabel: true }
              : {
                  labelAction: (
                    <TransitionLink
                      className="auth-forgot-link"
                      transition="page-transition-auth"
                      to="/reset-password"
                      state={{ ...step }}
                    >
                      Nie pamiętasz hasła?
                    </TransitionLink>
                  ),
                })}
            onChange={(event) => {
              setPassword(event.target.value);
              setInvalid(
                attempted && register
                  ? validatePassword(event.target.value, true)
                  : undefined,
              );
            }}
            inputAction={
              <PasswordToggle
                visible={visible}
                disabled={waiting !== null}
                onToggle={() => setVisible(!visible)}
              />
            }
          />
          <Button type="submit" disabled={waiting !== null}>
            <AuthButtonLabel
              busy={waiting === 'form'}
              busyLabel={register ? 'Tworzenie konta…' : 'Logowanie…'}
            >
              Kontynuuj
            </AuthButtonLabel>
          </Button>
        </form>
        {!noCodes && (
          <div className="auth-other">
            <Or />
            <Button
              variant="secondary"
              className="auth-outline-button"
              disabled={waiting !== null}
              onClick={askForCode}
            >
              <AuthButtonLabel
                busy={waiting === 'code'}
                busyLabel="Wysyłanie kodu…"
              >
                {register
                  ? 'Załóż konto kodem z e-maila'
                  : 'Zaloguj się kodem z e-maila'}
              </AuthButtonLabel>
            </Button>
          </div>
        )}
      </SignInFrame>
    </SignInGate>
  );
}
