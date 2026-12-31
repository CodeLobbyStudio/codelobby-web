import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { accountApi } from '../../../features/auth/api/accountApi';
import { authApi } from '../../../features/auth/api/authApi';
import type { UserProfile } from '../../../features/auth/api/profileApi';
import { AuthButtonLabel } from '../../../features/auth/AuthButtonLabel';
import { AuthFrame } from '../../../features/auth/AuthFrame';
import { foldSheet, sheetLate } from '../../../features/auth/sheet';
import { EmailAddress } from '../../../features/auth/EmailAddress';
import { leaveNotice, takeNotice } from '../../../features/auth/notice';
import { PasswordToggle } from '../../../features/auth/PasswordToggle';
import { session, useSession } from '../../../features/auth/session';
import {
  validateEmail,
  validatePassword,
} from '../../../features/auth/validation';
import { ApiError, noAnswer } from '../../../shared/api/http';
import { Alert } from '../../../shared/components/Alert';
import { Button } from '../../../shared/components/Button';
import { FormField } from '../../../shared/components/FormField';
import { useTransitionNavigate } from '../../pageTransition';
import { polishText } from '../../../shared/polishText';
import { later, nextMessage } from '../../../features/auth/later';
import { accountProblem } from '../accountAction';
import { anyProvider, avatarTone, displayName, providerList } from './identity';
import { Avatar } from '../../../shared/components/Avatar';
import { leaveProfileNotice } from './notice';
import { profilePaths } from './paths';
import { useFreshAccount } from './useFreshAccount';
import { AccountWho } from './ProfileParts';
import { RootMark } from '../../RootMark';
import { focusInView } from '../../scrollToSection';

/**
 * The way back from an operation's screen to its category: back in the history when the profile
 * opened it (the history stays as it was), otherwise to the category, the whole picture fading
 * as on "Wylogować się?". Taken once, however many clicks.
 */
function useExit(category: string) {
  const navigate = useTransitionNavigate();
  const { state } = useLocation();
  const fromProfile = state?.fromProfile === true;
  const gone = useRef(false);
  return () => {
    if (gone.current) return;
    gone.current = true;
    // The white panel folds back up first (sheet.ts), then the page it came from returns.
    foldSheet(() => {
      if (fromProfile) navigate(-1, undefined, 'page-transition-fade');
      else navigate(category, { replace: true }, 'page-transition-fade');
    });
  };
}

/** Escape is "Anuluj" (as on "Wylogować się?"), except while typing in a field. */
function useEscape(cancel: () => void) {
  const latest = useRef(cancel);
  useEffect(() => {
    latest.current = cancel;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (event.target instanceof HTMLElement &&
          event.target.matches('input, textarea, select'))
      )
        return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}

/** One request at a time, cancelled when the screen goes. */
function useRequest() {
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  useFreshAccount(busy);
  useEffect(() => () => request.current?.abort(), []);
  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      await action(controller.signal);
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return { busy, run };
}

/** The signed-in account the screen is about (RequireSession lets nobody else in). */
function useUser() {
  const state = useSession();
  return state.status === 'authenticated' ? state.user : null;
}

/** The main action and "Anuluj", one under the other (as on "Wylogować się?"). */
function Actions({
  busy,
  busyLabel,
  danger = false,
  submit = true,
  onAction,
  onCancel,
  cancelLabel = 'Anuluj',
  children,
}: {
  busy: boolean;
  busyLabel: string;
  danger?: boolean;
  /** The main button sends the form it stands in (otherwise `onAction`). */
  submit?: boolean;
  onAction?: () => void;
  onCancel: () => void;
  /** "Anuluj" unless the way back is one step ("Wróć"). */
  cancelLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="logout-actions">
      <Button
        type={submit ? 'submit' : 'button'}
        className={danger ? 'profile-danger-button' : undefined}
        disabled={busy}
        onClick={submit ? undefined : onAction}
      >
        <AuthButtonLabel busy={busy} busyLabel={busyLabel}>
          {children}
        </AuthButtonLabel>
      </Button>
      <Button
        variant="secondary"
        className="auth-outline-button"
        disabled={busy}
        onClick={onCancel}
      >
        {cancelLabel}
      </Button>
    </div>
  );
}

/** A link went to an address: where, what to do, and the way back to the settings. */
function Sent({
  email,
  children,
  onBack,
}: {
  email: string;
  children: ReactNode;
  onBack: () => void;
}) {
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => message.current?.focus({ preventScroll: true }), []);
  return (
    <div className="auth-inbox">
      <div ref={message} tabIndex={-1} className="auth-inbox-message">
        <p className="auth-lead">{polishText(children)}</p>
        <p className="auth-inbox-email">
          <EmailAddress address={email} />
        </p>
      </div>
      <div className="auth-inbox-hint">
        <p>{polishText('Nie widzisz wiadomości? Sprawdź folder Spam.')}</p>
      </div>
      <div className="logout-actions">
        <Button onClick={onBack}>Wróć do ustawień</Button>
      </div>
    </div>
  );
}

/**
 * A change of step inside the white panel (the form, "Nie pamiętasz hasła?", "Sprawdź
 * skrzynkę"): the panel grows or shrinks to the new content instead of jumping, the title's words
 * cross-fade (AuthFrame) and the new content rises in (sheet.css). At once with less motion.
 */
function useStepResize(step: string | undefined) {
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(step);
  const height = useRef<number>(undefined);
  const resizing = useRef<Animation>(undefined);

  useLayoutEffect(() => {
    const panel = box.current?.querySelector<HTMLElement>('.auth-panel');
    if (!panel || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (resizing.current?.playState !== 'running')
        height.current = panel.getBoundingClientRect().height;
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const panel = box.current?.querySelector<HTMLElement>('.auth-panel');
    const from = was.current;
    was.current = step;
    if (!panel || from === step) return;
    // From now on the new content comes in right away, not after the panel's unfolding.
    box.current?.setAttribute('data-stepped', '');
    const before =
      resizing.current?.playState === 'running'
        ? panel.getBoundingClientRect().height
        : height.current;
    resizing.current?.cancel();
    const after = panel.getBoundingClientRect().height;
    height.current = after;
    if (
      before === undefined ||
      Math.abs(before - after) <= 1 ||
      typeof panel.animate !== 'function' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const change = Math.abs(after - before);
    resizing.current = panel.animate(
      [
        { height: `${before}px`, overflow: 'clip' },
        { height: `${after}px`, overflow: 'clip' },
      ],
      {
        duration: Math.round(Math.min(460, 280 + change * 0.5)),
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    );
  }, [step]);

  return box;
}

/**
 * The one layout of the operations' screens: the sign-in screens' frame (mark, title, light and
 * fields), the whole block centred in the screen's real height, a little above the middle. A long
 * form starts higher, a short one lower; a screen too low for it scrolls, and an error opening
 * under a field never cuts anything off (profile.css: .operation-screen).
 */
function OperationScreen({
  user,
  title,
  step,
  busy,
  children,
}: {
  user: UserProfile;
  title: string;
  step?: string;
  /** The request is on its way; refused, the focus goes to what it said. */
  busy: boolean;
  children: ReactNode;
}) {
  const [late] = useState(sheetLate);
  const box = useStepResize(step);
  const asked = useRef(false);
  useEffect(() => {
    const answered = asked.current && !busy;
    asked.current = busy;
    if (!answered) return;
    focusInView(
      box.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        box.current?.querySelector<HTMLElement>('.auth-result:not(:empty)') ??
        null,
    );
  }, [box, busy]);
  // Another step in the same screen: the button pressed has gone with the last one, so its words
  // take the focus. Not a field, which on a phone would open the keyboard over them.
  const steppedTo = useRef(step);
  useEffect(() => {
    if (steppedTo.current === step) return;
    steppedTo.current = step;
    if (document.activeElement && document.activeElement !== document.body)
      return;
    const words =
      box.current?.querySelector<HTMLElement>('.auth-body .auth-lead') ??
      box.current?.querySelector<HTMLElement>('#auth-title');
    if (!words) return;
    words.tabIndex = -1;
    words.focus({ preventScroll: true });
  }, [box, step]);
  return (
    <div className="operation-screen account-sheet" data-late={late} ref={box}>
      <RootMark has="account-sheet" />
      <AuthFrame
        title={title}
        step={step}
        mark={
          <Avatar
            className="logout-account-avatar account-avatar"
            name={displayName(user) || user.email}
            tone={avatarTone(user)}
          />
        }
      >
        {/* Polish line breaks in its own words (polishText goes into tags, not components). */}
        {polishText(children)}
      </AuthFrame>
    </div>
  );
}

/** A refused request in words, by the field it is about where there is one. */
function fieldOf(failure: unknown): 'email' | 'password' | undefined {
  if (!(failure instanceof ApiError)) return undefined;
  if (failure.code === 'PASSWORD_INCORRECT') return 'password';
  if (
    [
      'EMAIL_ALREADY_EXISTS',
      'EMAIL_UNCHANGED',
      'EMAIL_DISPOSABLE',
      'EMAIL_NOT_DELIVERABLE',
      'CONFIRMATION_MISMATCH',
    ].includes(failure.code)
  )
    return 'email';
  return undefined;
}

/** The links of a change are counted for the account, whatever address they go to. */
function changeProblem(failure: unknown) {
  if (failure instanceof ApiError) {
    if (failure.code === 'EMAIL_SENT_RECENTLY')
      return `Poprzedni link wysłaliśmy przed chwilą. Kolejny, także na inny adres, możesz wysłać ${later(failure.retryAfterMs)}.`;
    if (failure.code === 'EMAIL_DAILY_LIMIT')
      return `Wysłaliśmy już dużo linków do zmiany adresu. ${nextMessage(failure.retryAfterMs, 'Następny')}`;
  }
  return accountProblem(failure);
}

/**
 * The account has got a password since this page heard of it (set by a link in another tab): read
 * anew, the field for it stands here, with what the server said about it.
 */
function noteNewPassword(
  field: 'email' | 'password' | undefined,
  had: boolean,
) {
  if (field === 'password' && !had) void session.reload().catch(() => {});
}

/** "Pokaż hasło" for one field; the password shows at once (no animation of its own). */
function usePasswordShown() {
  const [shown, setShown] = useState(false);
  return { shown, toggle: () => setShown((value) => !value) };
}

/** "Zmiana adresu e-mail": a link to the new address; the account changes when it is opened. */
export function EmailChangePage() {
  const user = useUser();
  return user ? <EmailChange key={user.id} user={user} /> : null;
}

function EmailChange({ user }: { user: UserProfile }) {
  const exit = useExit(profilePaths.account);
  useEscape(exit);
  const hasPassword = user.hasPassword !== false;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const shown = usePasswordShown();
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [problem, setProblem] = useState('');
  const [sentTo, setSentTo] = useState('');
  const { busy, run } = useRequest();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    const found = {
      email: validateEmail(address, true),
      // Longer than any password can be: the server would only say that something is wrong.
      password: !hasPassword
        ? undefined
        : !password
          ? 'Podaj obecne hasło.'
          : password.length > 72
            ? 'Nieprawidłowe hasło.'
            : undefined,
    };
    setErrors(found);
    setProblem('');
    if (found.email || found.password) {
      event.currentTarget
        .querySelector<HTMLInputElement>(
          found.email ? '[name=newEmail]' : '[name=currentPassword]',
        )
        ?.focus();
      return;
    }
    void run(async (signal) => {
      try {
        const sent = await session.call((token) =>
          accountApi.changeEmail(
            token,
            address,
            hasPassword ? password : undefined,
            signal,
          ),
        );
        if (signal.aborted) return;
        setPassword('');
        setSentTo(sent.email);
      } catch (failure) {
        if (signal.aborted) return;
        const field = fieldOf(failure);
        noteNewPassword(field, hasPassword);
        if (field) setErrors({ [field]: accountProblem(failure) });
        // The page's own check of an address is loose: the rest the server sees.
        else if (
          failure instanceof ApiError &&
          failure.code === 'VALIDATION_ERROR'
        )
          setErrors({ email: 'Podaj poprawny adres e-mail.' });
        else setProblem(changeProblem(failure));
      }
    });
  }

  return (
    <OperationScreen
      user={user}
      title={sentTo ? 'Sprawdź skrzynkę' : 'Zmień adres e-mail'}
      step={sentTo ? 'sent' : 'form'}
      busy={busy}
    >
      {sentTo ? (
        <Sent email={sentTo} onBack={exit}>
          Aby zmienić adres konta, kliknij link w wiadomości wysłanej na:
        </Sent>
      ) : (
        <>
          <AccountWho user={user} />
          <p className="auth-lead profile-operation-lead">
            Na nowy adres wyślemy link do potwierdzenia zmiany. Potem zalogujesz
            się nowym adresem. {anyProvider()} otworzy to konto tylko wtedy, gdy
            ma ten sam adres.
          </p>
          <div className="auth-result" tabIndex={-1}>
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
            className="auth-form"
            onSubmit={submit}
            noValidate
            aria-busy={busy}
          >
            <FormField
              label="Nowy adres e-mail"
              name="newEmail"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nazwa@example.com"
              required
              value={email}
              disabled={busy}
              error={errors.email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
            />
            {hasPassword && (
              <FormField
                label="Obecne hasło"
                name="currentPassword"
                type={shown.shown ? 'text' : 'password'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="current-password"
                required
                value={password}
                disabled={busy}
                error={errors.password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors((current) => ({
                    ...current,
                    password: undefined,
                  }));
                }}
                inputAction={
                  <PasswordToggle
                    visible={shown.shown}
                    disabled={busy}
                    onToggle={shown.toggle}
                  />
                }
              />
            )}
            <Actions busy={busy} busyLabel="Wysyłanie…" onCancel={exit}>
              Wyślij link potwierdzający
            </Actions>
          </form>
        </>
      )}
    </OperationScreen>
  );
}

/**
 * "Zmiana hasła": the present password and a new one (other devices are signed out, this one
 * stays). Forgotten, or an account from Google, Microsoft or GitHub without one: a link by e-mail
 * sets it.
 */
export function PasswordChangePage() {
  const user = useUser();
  return user ? <PasswordChange key={user.id} user={user} /> : null;
}

function PasswordChange({ user }: { user: UserProfile }) {
  const exit = useExit(profilePaths.account);
  useEscape(exit);
  const hasPassword = user.hasPassword !== false;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const currentShown = usePasswordShown();
  const nextShown = usePasswordShown();
  const [errors, setErrors] = useState<{ current?: string; next?: string }>({});
  const [problem, setProblem] = useState('');
  /**
   * The form; "Nie pamiętasz hasła?" (asking before anything is sent: a link by e-mail sets a new
   * password); "Sprawdź skrzynkę" once it went.
   */
  const [step, setStep] = useState<'form' | 'forgot' | 'sent'>('form');
  const { busy, run } = useRequest();
  /** The new password of a try that got no answer: the server may have set it. */
  const unanswered = useRef<string>(undefined);
  /** The problem said now is only that: no answer came. */
  const [unsure, setUnsure] = useState(false);

  function sendLink() {
    setProblem('');
    void run(async (signal) => {
      try {
        await authApi.forgotPassword(user.email, signal);
        if (signal.aborted) return;
        setStep('sent');
      } catch (failure) {
        if (!signal.aborted) setProblem(accountProblem(failure));
      }
    });
  }

  function forgot() {
    setProblem('');
    setErrors({});
    setStep('forgot');
  }

  function backToForm() {
    setProblem('');
    setStep('form');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      current: current ? undefined : 'Podaj obecne hasło.',
      next: validatePassword(next, true),
    };
    setErrors(found);
    setProblem('');
    if (found.current || found.next) {
      event.currentTarget
        .querySelector<HTMLInputElement>(
          found.current ? '[name=currentPassword]' : '[name=newPassword]',
        )
        ?.focus();
      return;
    }
    void run(async (signal) => {
      const changed = (token: string) => {
        session.adoptToken(token);
        leaveProfileNotice(
          'Hasło zostało zmienione. Wylogowaliśmy Cię na pozostałych urządzeniach.',
        );
        exit();
      };
      // A change that went through signs this device out as well: the sign-in page then says why.
      if (unanswered.current !== undefined)
        leaveNotice(
          'Hasło mogło zostać zmienione przy poprzedniej próbie. Zaloguj się nowym, a jeśli nie działa, dotychczasowym.',
        );
      try {
        const token = await session.call((auth) =>
          accountApi.changePassword(auth, current, next, signal),
        );
        if (signal.aborted) return;
        takeNotice();
        changed(token);
      } catch (failure) {
        if (signal.aborted) return;
        takeNotice();
        setUnsure(noAnswer(failure));
        if (noAnswer(failure)) unanswered.current = next;
        else if (
          fieldOf(failure) === 'password' &&
          unanswered.current === next
        ) {
          // "Nieprawidłowe hasło" may be true only because the try before did change it: then the
          // new one opens the account.
          const opened = await authApi
            .login({ email: user.email, password: next }, signal)
            .catch(() => undefined);
          if (signal.aborted) return;
          if (opened) {
            changed(opened.accessToken);
            return;
          }
        }
        if (fieldOf(failure) === 'password')
          setErrors({ current: accountProblem(failure) });
        else setProblem(accountProblem(failure));
      }
    });
  }

  const title =
    step === 'sent'
      ? 'Sprawdź skrzynkę'
      : step === 'forgot'
        ? 'Ustaw nowe hasło'
        : hasPassword
          ? 'Zmień hasło'
          : 'Ustaw hasło';
  return (
    <OperationScreen user={user} title={title} step={step} busy={busy}>
      {step === 'sent' ? (
        <Sent email={user.email} onBack={exit}>
          Aby ustawić nowe hasło, kliknij link w wiadomości wysłanej na:
        </Sent>
      ) : step === 'forgot' ? (
        <>
          <AccountWho user={user} />
          <p className="auth-lead profile-operation-lead">
            Wyślemy Ci e-mail z linkiem do ustawienia nowego hasła.
          </p>
          <div className="auth-result" tabIndex={-1}>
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
          <Actions
            busy={busy}
            busyLabel="Wysyłanie…"
            submit={false}
            onAction={sendLink}
            onCancel={backToForm}
            cancelLabel="Wróć"
          >
            Wyślij link
          </Actions>
        </>
      ) : (
        <>
          <AccountWho user={user} />
          <div className="auth-result" tabIndex={-1}>
            {problem && (
              <Alert
                title={
                  hasPassword
                    ? unsure
                      ? 'Nie wiemy, czy hasło zostało zmienione'
                      : 'Nie udało się zmienić hasła'
                    : 'Nie udało się wysłać linku'
                }
                variant="error"
                announce
              >
                {problem}
              </Alert>
            )}
          </div>
          {hasPassword ? (
            <form
              className="auth-form profile-operation-form"
              onSubmit={submit}
              noValidate
              aria-busy={busy}
            >
              <FormField
                label="Obecne hasło"
                name="currentPassword"
                type={currentShown.shown ? 'text' : 'password'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="current-password"
                required
                value={current}
                disabled={busy}
                error={errors.current}
                onChange={(event) => {
                  setCurrent(event.target.value);
                  setErrors((found) => ({ ...found, current: undefined }));
                }}
                labelAction={
                  <button
                    type="button"
                    className="auth-forgot-link"
                    disabled={busy}
                    onClick={forgot}
                  >
                    Nie pamiętasz hasła?
                  </button>
                }
                inputAction={
                  <PasswordToggle
                    visible={currentShown.shown}
                    disabled={busy}
                    onToggle={currentShown.toggle}
                  />
                }
              />
              <FormField
                label="Nowe hasło"
                name="newPassword"
                type={nextShown.shown ? 'text' : 'password'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="new-password"
                required
                hint="Użyj co najmniej 8 znaków."
                value={next}
                disabled={busy}
                error={errors.next}
                onChange={(event) => {
                  setNext(event.target.value);
                  setErrors((found) => ({ ...found, next: undefined }));
                }}
                inputAction={
                  <PasswordToggle
                    visible={nextShown.shown}
                    disabled={busy}
                    onToggle={nextShown.toggle}
                  />
                }
              />
              <Actions busy={busy} busyLabel="Zapisywanie…" onCancel={exit}>
                Zmień hasło
              </Actions>
            </form>
          ) : (
            <>
              <p className="auth-lead profile-operation-lead">
                Logujesz się przez {providerList()}. Ustaw hasło, aby logować
                się także hasłem.
              </p>
              <Actions
                busy={busy}
                busyLabel="Wysyłanie…"
                submit={false}
                onAction={sendLink}
                onCancel={exit}
              >
                Wyślij link
              </Actions>
            </>
          )}
        </>
      )}
    </OperationScreen>
  );
}

/** "Wylogować wszędzie?": every session of the account ends, this one too. */
export function SessionsEndPage() {
  const user = useUser();
  return user ? <SessionsEnd key={user.id} user={user} /> : null;
}

function SessionsEnd({ user }: { user: UserProfile }) {
  const navigate = useNavigate();
  const exit = useExit(profilePaths.account);
  useEscape(exit);
  const [problem, setProblem] = useState('');
  const { busy, run } = useRequest();
  return (
    <OperationScreen
      user={user}
      busy={busy}
      title="Wylogować się ze wszystkich urządzeń?"
    >
      <AccountWho user={user} />
      {/*
        What the server does (POST /auth/logout-everywhere): every session of the account ends and
        none can be renewed; this device signs out at once. A sign-in already open elsewhere works
        until its access runs out (15 minutes by default) and then needs a new sign-in.
      */}
      <p className="auth-lead profile-operation-lead">
        Wylogujemy Cię ze wszystkich urządzeń, także z tego. Na pozostałych może
        to potrwać do 15 minut.
      </p>
      <div className="auth-result" tabIndex={-1}>
        {problem && (
          <Alert title="Nie udało się wylogować" variant="error" announce>
            {problem}
          </Alert>
        )}
      </div>
      <Actions
        busy={busy}
        busyLabel="Wylogowywanie…"
        submit={false}
        onAction={() =>
          void run(async (signal) => {
            setProblem('');
            try {
              await session.logoutEverywhere(signal);
              leaveNotice('Wylogowano ze wszystkich urządzeń.');
              navigate('/login', { replace: true });
            } catch (failure) {
              if (!signal.aborted) setProblem(accountProblem(failure));
            }
          })
        }
        onCancel={exit}
      >
        Wyloguj ze wszystkich urządzeń
      </Actions>
    </OperationScreen>
  );
}

/** "Usunąć konto?": for good, after typing the account's address (and its password). */
export function DeleteAccountPage() {
  const user = useUser();
  return user ? <DeleteAccount key={user.id} user={user} /> : null;
}

function DeleteAccount({ user }: { user: UserProfile }) {
  const navigate = useNavigate();
  const exit = useExit(profilePaths.privacy);
  useEscape(exit);
  const hasPassword = user.hasPassword !== false;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const shown = usePasswordShown();
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [problem, setProblem] = useState('');
  const { busy, run } = useRequest();
  /** A deletion went out and got no answer: the account may be gone. */
  const unanswered = useRef(false);
  /** The problem said now is only that: no answer came. */
  const [unsure, setUnsure] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      email:
        email.trim().toLowerCase() === user.email.toLowerCase()
          ? undefined
          : 'Wpisany adres nie zgadza się z adresem konta.',
      password: hasPassword && !password ? 'Podaj hasło.' : undefined,
    };
    setErrors(found);
    setProblem('');
    if (found.email || found.password) {
      event.currentTarget
        .querySelector<HTMLInputElement>(
          found.email ? '[name=confirmEmail]' : '[name=deletePassword]',
        )
        ?.focus();
      return;
    }
    void run(async (signal) => {
      // Gone already, the account refuses the next try and signs out: the sign-in page says why.
      if (unanswered.current)
        leaveNotice('Konto zostało usunięte przy poprzedniej próbie.');
      try {
        await session.call((token) =>
          accountApi.deleteAccount(
            token,
            email.trim(),
            hasPassword ? password : undefined,
            signal,
          ),
        );
        if (signal.aborted) return;
        // Signed out, the sign-in page says the account is gone.
        leaveNotice(
          'Konto zostało usunięte. Dziękujemy za korzystanie z CodeLobby.',
        );
        // First out, then to the sign-in page: the other way round the way back to this screen
        // ("deleting the account") would be kept for whoever signs in next.
        flushSync(() => session.logout());
        navigate('/login', { replace: true });
      } catch (failure) {
        if (signal.aborted) return;
        takeNotice();
        setUnsure(noAnswer(failure));
        if (noAnswer(failure)) unanswered.current = true;
        const field = fieldOf(failure);
        noteNewPassword(field, hasPassword);
        if (field) setErrors({ [field]: accountProblem(failure) });
        else setProblem(accountProblem(failure));
      }
    });
  }

  return (
    <OperationScreen user={user} busy={busy} title="Usunąć konto?">
      <AccountWho user={user} />
      <p className="auth-lead profile-operation-lead">
        Trwale usuniemy Twoje konto i dane osobowe, a Ty stracisz dostęp do
        swoich zadań i lobby. Rozwiązania i wyniki zostaną w lobby, ale bez
        Twoich danych. Tej operacji nie można cofnąć.
      </p>
      <div className="auth-result" tabIndex={-1}>
        {problem && (
          <Alert
            title={
              unsure
                ? 'Nie wiemy, czy konto zostało usunięte'
                : 'Nie udało się usunąć konta'
            }
            variant="error"
            announce
          >
            {problem}
          </Alert>
        )}
      </div>
      <form className="auth-form" onSubmit={submit} noValidate aria-busy={busy}>
        <FormField
          label="Aby potwierdzić, wpisz adres e-mail konta"
          name="confirmEmail"
          type="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          disabled={busy}
          error={errors.email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
        />
        {hasPassword && (
          <FormField
            label="Hasło"
            name="deletePassword"
            type={shown.shown ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="current-password"
            required
            value={password}
            disabled={busy}
            error={errors.password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            inputAction={
              <PasswordToggle
                visible={shown.shown}
                disabled={busy}
                onToggle={shown.toggle}
              />
            }
          />
        )}
        <Actions busy={busy} busyLabel="Usuwanie…" danger onCancel={exit}>
          Usuń konto
        </Actions>
      </form>
    </OperationScreen>
  );
}
