import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The providers are read when the module loads: set them before the app is imported.
vi.hoisted(() => {
  vi.stubEnv('VITE_SIGN_IN_PROVIDERS', 'google,github');
});
vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

import { App } from '../src/app/App';
import { session } from '../src/features/auth/session';
import { forgetSteps } from '../src/features/auth/steps';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  session.logout();
  forgetSteps();
});

const json = (data: unknown, status = 200, headers?: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers });
const refused = (status: number, code: string, retryAfter?: number) =>
  json(
    { code, message: 'PRIVATE' },
    status,
    retryAfter === undefined ? undefined : { 'Retry-After': `${retryAfter}` },
  );
const profile = {
  id: 7,
  email: 'ada@poczta.pl',
  createdAt: '2026-12-17T00:00:00Z',
  firstName: 'Ada',
  lastName: 'Nowak',
  studentNumber: null,
};
const signedIn = () => json({ accessToken: 'app-token', tokenType: 'Bearer' });
const codeSent = (ticket = 'ticket-1') =>
  json({ email: 'ada@poczta.pl', ticket, resendAfterSeconds: 60 }, 202);

/** Answers by address, each path its answers in order: how the screens ask matters, not when. */
function server(answers: Record<string, Response[]>) {
  const fetch = vi.fn((url: string) => {
    const next = answers[url.replace('/api/auth', '')]?.shift();
    if (next) return Promise.resolve(next);
    if (url === '/api/users/me') return Promise.resolve(json(profile));
    return Promise.resolve(json([]));
  });
  vi.stubGlobal('fetch', fetch);
  return {
    fetch,
    bodies: (path: string) =>
      (fetch.mock.calls as unknown as [string, RequestInit][])
        .filter(([url]) => url === `/api/auth${path}`)
        .map(([, options]) => JSON.parse(options.body as string) as unknown),
  };
}

function open(path = '/login', state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <App />
    </MemoryRouter>,
  );
}
async function typeAddress(address = 'ada@poczta.pl') {
  await userEvent.type(screen.getByLabelText('E-mail'), address);
  await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
}
const title = (name: string) =>
  screen.findByRole('heading', { level: 1, name });

describe('after the address, the site knows what comes next', () => {
  it('asks for the password of an account that has one, and signs in', async () => {
    const { bodies } = server({
      '/email/start': [json({ next: 'PASSWORD' })],
      '/login': [signedIn()],
    });
    open();
    await typeAddress();

    await title('Podaj hasło');
    expect(bodies('/email/start')).toEqual([{ email: 'ada@poczta.pl' }]);
    // The address stays in sight and for password managers, but it is not the one to fill in.
    const address = screen.getByLabelText('E-mail');
    expect(address).toHaveValue('ada@poczta.pl');
    expect(address).toHaveAttribute('readonly');
    expect(address).toHaveAttribute('autocomplete', 'username');
    const password = screen.getByLabelText('Hasło');
    expect(password).toHaveFocus();
    expect(password).toHaveAttribute('autocomplete', 'current-password');
    // The site is sure: nothing about "do you have an account?".
    expect(screen.queryByText(/konta\?/)).not.toBeInTheDocument();

    await userEvent.type(password, 'dobre-haslo{Enter}');
    await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
    expect(bodies('/login')).toEqual([
      { email: 'ada@poczta.pl', password: 'dobre-haslo' },
    ]);
  });

  it('says the password is wrong under it, ready to type again', async () => {
    server({
      '/email/start': [json({ next: 'PASSWORD' })],
      '/login': [refused(401, 'INVALID_CREDENTIALS')],
    });
    open();
    await typeAddress();
    const password = await screen.findByLabelText('Hasło');
    await userEvent.type(password, 'zle-haslo{Enter}');

    expect(await screen.findByText('Nieprawidłowe hasło.')).toBeVisible();
    expect(password).toHaveFocus();
    expect(password).toHaveAttribute('aria-invalid', 'true');
  });

  it('makes a new account with a password, then the code from the e-mail opens it', async () => {
    const { bodies } = server({
      '/email/start': [json({ next: 'SIGN_UP' })],
      '/register': [codeSent()],
      '/email/code/verify': [
        json({
          accessToken: 'app-token',
          tokenType: 'Bearer',
          returnTo: '/lobbies',
        }),
      ],
    });
    open();
    await typeAddress();

    await title('Utwórz hasło');
    const password = screen.getByLabelText('Hasło');
    expect(password).toHaveAttribute('autocomplete', 'new-password');
    await userEvent.type(password, 'nowe-haslo{Enter}');

    await title('Sprawdź skrzynkę');
    expect(bodies('/register')).toEqual([
      {
        email: 'ada@poczta.pl',
        password: 'nowe-haslo',
        returnTo: '/lobbies',
        acceptTerms: true,
      },
    ]);
    const code = screen.getByLabelText('Kod');
    expect(code).toHaveFocus();
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    // The sixth digit sends it, no button needed.
    await userEvent.type(code, '123456');
    await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
    expect(bodies('/email/code/verify')).toEqual([
      { ticket: 'ticket-1', code: '123456' },
    ]);
  });

  it('makes a new account without a password when the person prefers a code', async () => {
    const { bodies } = server({
      '/email/start': [json({ next: 'SIGN_UP' })],
      '/register': [codeSent()],
    });
    open();
    await typeAddress();
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Załóż konto kodem z e-maila',
      }),
    );

    await title('Sprawdź skrzynkę');
    expect(bodies('/register')).toEqual([
      { email: 'ada@poczta.pl', returnTo: '/lobbies', acceptTerms: true },
    ]);
    // Changed their mind: a password after all.
    expect(screen.getByRole('link', { name: 'Użyj hasła' })).toHaveAttribute(
      'href',
      '/register/password',
    );
  });

  it('sends a code at once to an account made with Google or GitHub, and offers those too', async () => {
    const { bodies } = server({
      '/email/start': [json({ next: 'NO_PASSWORD' })],
      '/email/code': [codeSent()],
    });
    open();
    await typeAddress();

    await title('Sprawdź skrzynkę');
    expect(bodies('/email/code')).toEqual([{ email: 'ada@poczta.pl' }]);
    expect(
      screen.getByRole('button', { name: 'Kontynuuj z Google' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('link', { name: 'Użyj hasła' }),
    ).not.toBeInTheDocument();
  });

  it('signs in with a code instead of the password', async () => {
    const { bodies } = server({
      '/email/start': [json({ next: 'PASSWORD' })],
      '/email/code': [codeSent()],
    });
    open();
    await typeAddress();
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Zaloguj się kodem z e-maila',
      }),
    );

    await title('Sprawdź skrzynkę');
    expect(bodies('/email/code')).toHaveLength(1);
    await userEvent.click(screen.getByRole('link', { name: 'Użyj hasła' }));
    await title('Podaj hasło');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
  });

  it('goes back to the address with "Zmień", ready to correct', async () => {
    server({ '/email/start': [json({ next: 'PASSWORD' })] });
    open();
    await typeAddress();
    await userEvent.click(
      await screen.findByRole('link', { name: 'Zmień adres e-mail' }),
    );
    await title('Zaloguj się lub załóż konto');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('readonly');
  });

  it("has the corrected address after the browser's back, not the mistyped one", async () => {
    server({
      '/email/start': [json({ next: 'PASSWORD' }), json({ next: 'PASSWORD' })],
    });
    const Back = () => {
      const navigate = useNavigate();
      return <button onClick={() => void navigate(-1)}>Wstecz</button>;
    };
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
        <Back />
      </MemoryRouter>,
    );
    await typeAddress('ada@poczta.p');
    await userEvent.click(
      await screen.findByRole('link', { name: 'Zmień adres e-mail' }),
    );
    await title('Zaloguj się lub załóż konto');
    await userEvent.clear(screen.getByLabelText('E-mail'));
    await typeAddress('ada@poczta.pl');
    await title('Podaj hasło');
    await userEvent.click(screen.getByRole('button', { name: 'Wstecz' }));
    await title('Zaloguj się lub załóż konto');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
  });

  it('says an address that cannot get mail is wrong, under the field', async () => {
    server({
      '/email/start': [json({ next: 'NO_PASSWORD' })],
      '/email/code': [refused(400, 'EMAIL_NOT_DELIVERABLE')],
    });
    open();
    await typeAddress();
    const address = screen.getByLabelText('E-mail');
    await waitFor(() =>
      expect(address).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(address).toHaveFocus();
    expect(screen.queryByText('PRIVATE')).not.toBeInTheDocument();
  });
});

describe('a server that cannot say what comes next', () => {
  it('goes on to the password with both ways open when it was asked too often', async () => {
    server({ '/email/start': [refused(429, 'RATE_LIMIT_EXCEEDED', 40)] });
    open();
    await typeAddress();

    await title('Podaj hasło');
    expect(screen.getByText('Nie masz jeszcze konta?')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Zaloguj się kodem z e-maila' }),
    ).toBeEnabled();
    await userEvent.click(screen.getByRole('link', { name: 'Załóż konto' }));
    await title('Utwórz hasło');
    expect(screen.getByText('Masz już konto?')).toBeVisible();
  });

  it('works with one from before codes: password, new account, a link', async () => {
    server({
      '/email/start': [refused(401, 'INVALID_TOKEN')],
      '/register': [
        json({ email: 'ada@poczta.pl', resendAfterSeconds: 60 }, 202),
      ],
    });
    open();
    await typeAddress();

    await title('Podaj hasło');
    expect(
      screen.queryByRole('button', { name: /kodem z e-maila/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Załóż konto' }));
    await title('Utwórz hasło');
    expect(screen.getByText(/potwierdzisz adres linkiem/)).toBeVisible();
    await userEvent.type(screen.getByLabelText('Hasło'), 'nowe-haslo{Enter}');

    await title('Sprawdź skrzynkę');
    expect(screen.getByText(/Kliknij link/)).toBeVisible();
    expect(screen.queryByLabelText('Kod')).not.toBeInTheDocument();
  });

  it('stays on the address when the server does not work at all', async () => {
    server({ '/email/start': [refused(503, 'INTERNAL_SERVER_ERROR')] });
    open();
    await typeAddress();
    expect(
      await screen.findByText('Nie udało się przejść dalej'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Kontynuuj' })).toBeEnabled();
  });
});

describe('the code from the e-mail', () => {
  const codeStep = (more: object = {}) => ({
    returnTo: '/lobbies',
    email: 'ada@poczta.pl',
    code: { ticket: 'ticket-1', sentAt: Date.now(), resendAfterSeconds: 60 },
    signUp: false,
    ...more,
  });

  it('takes a pasted code whole, spaces and all', async () => {
    const { bodies } = server({ '/email/code/verify': [signedIn()] });
    open('/login/code', codeStep());
    await userEvent.click(screen.getByLabelText('Kod'));
    await userEvent.paste('Twój kod: 123 456');
    await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
    expect(bodies('/email/code/verify')).toEqual([
      { ticket: 'ticket-1', code: '123456' },
    ]);
  });

  it('says when it is wrong or over, and selects it to type over', async () => {
    const { bodies } = server({
      '/email/code/verify': [
        refused(400, 'EMAIL_CODE_WRONG'),
        refused(400, 'EMAIL_CODE_ENDED'),
      ],
    });
    open('/login/code', codeStep());
    const code = screen.getByLabelText<HTMLInputElement>('Kod');
    await userEvent.type(code, '111111');
    expect(await screen.findByText(/To nie jest ten kod/)).toBeVisible();
    // The focus never leaves the field, so the message itself has to be read out.
    expect(screen.getByRole('alert')).toHaveTextContent('To nie jest ten kod');
    expect(code).toHaveFocus();
    expect([code.selectionStart, code.selectionEnd]).toEqual([0, 6]);

    await userEvent.type(code, '222222', {
      initialSelectionStart: 0,
      initialSelectionEnd: 6,
    });
    expect(await screen.findByText(/Ten kod już nie działa/)).toBeVisible();
    expect(bodies('/email/code/verify')).toHaveLength(2);
  });

  it('asks for all six digits before sending', async () => {
    const { fetch } = server({});
    open('/login/code', codeStep());
    await userEvent.type(screen.getByLabelText('Kod'), '123{Enter}');
    expect(screen.getByText('Wpisz 6 cyfr z wiadomości.')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends another code after a minute; the new one is then entered with its own ticket', async () => {
    vi.useFakeTimers();
    const { bodies } = server({
      '/email/code/resend': [codeSent('ticket-2')],
      '/email/code/verify': [refused(400, 'EMAIL_CODE_WRONG')],
    });
    open('/login/code', codeStep());
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
    // Second by second: each shown number sets the timer for the next one.
    for (let second = 0; second < 62; second += 1)
      await act(() => vi.advanceTimersByTimeAsync(1000));
    fireEvent.click(screen.getByRole('button', { name: 'Wyślij ponownie' }));
    await act(() => vi.advanceTimersByTimeAsync(50));

    expect(bodies('/email/code/resend')).toEqual([{ ticket: 'ticket-1' }]);
    expect(screen.getByRole('status')).toHaveTextContent('Wysłaliśmy nowy kod');
    fireEvent.change(screen.getByLabelText('Kod'), {
      target: { value: '123456' },
    });
    await act(() => vi.advanceTimersByTimeAsync(50));
    expect(bodies('/email/code/verify')).toEqual([
      { ticket: 'ticket-2', code: '123456' },
    ]);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
  });

  it('starts from the address when it is too late for another code', async () => {
    const step = codeStep();
    step.code.sentAt -= 120_000;
    server({ '/email/code/resend': [refused(400, 'EMAIL_CODE_ENDED')] });
    open('/login/code', step);
    await userEvent.click(
      screen.getByRole('button', { name: 'Wyślij ponownie' }),
    );
    expect(
      await screen.findByText('Nie możemy wysłać kolejnego kodu'),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Zacznij jeszcze raz' }),
    ).toHaveAttribute('href', '/login');
  });

  it('goes back and on again with the newest code, not the first one', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { bodies } = server({
      '/email/start': [
        json({ next: 'NO_PASSWORD' }),
        json({ next: 'NO_PASSWORD' }),
      ],
      '/email/code': [
        codeSent('ticket-1'),
        refused(429, 'EMAIL_SENT_RECENTLY', 50),
      ],
      '/email/code/resend': [codeSent('ticket-2')],
      '/email/code/verify': [refused(400, 'EMAIL_CODE_WRONG')],
    });
    open();
    await user.type(screen.getByLabelText('E-mail'), 'Ada@poczta.pl{Enter}');
    await title('Sprawdź skrzynkę');
    for (let second = 0; second < 62; second += 1)
      await act(() => vi.advanceTimersByTimeAsync(1000));
    await user.click(screen.getByRole('button', { name: 'Wyślij ponownie' }));
    await waitFor(() => expect(bodies('/email/code/resend')).toHaveLength(1));
    await user.click(screen.getByRole('link', { name: 'Zmień adres e-mail' }));
    const address = await screen.findByLabelText('E-mail');
    await user.clear(address);
    await user.type(address, 'ada@poczta.pl{Enter}');
    await title('Sprawdź skrzynkę');
    await user.type(screen.getByLabelText('Kod'), '123456');

    await waitFor(() =>
      expect(bodies('/email/code/verify')).toEqual([
        { ticket: 'ticket-2', code: '123456' },
      ]),
    );
  });

  it('does not take the code of another password for the one just chosen', async () => {
    server({
      '/register': [codeSent(), refused(429, 'EMAIL_SENT_RECENTLY', 50)],
    });
    open('/register/password', { email: 'ada@poczta.pl' });
    await userEvent.type(
      screen.getByLabelText('Hasło'),
      'pierwsze-haslo{Enter}',
    );
    await title('Sprawdź skrzynkę');
    await userEvent.click(
      screen.getByRole('link', { name: 'Zmień adres e-mail' }),
    );
    await title('Zaloguj się lub załóż konto');
    // The first code would set the first password: the person waits for one that sets this one.
    cleanup();
    open('/register/password', { email: 'ada@poczta.pl' });
    await userEvent.type(screen.getByLabelText('Hasło'), 'drugie-haslo{Enter}');

    expect(
      await screen.findByText('Nie udało się założyć konta'),
    ).toBeVisible();
    expect(screen.queryByLabelText('Kod')).not.toBeInTheDocument();
  });

  it('does not say a code went when nobody knows whether the address has an account', async () => {
    server({
      '/email/start': [refused(429, 'RATE_LIMIT_EXCEEDED', 40)],
      '/email/code': [codeSent()],
    });
    open();
    await typeAddress();
    await title('Podaj hasło');
    await userEvent.click(
      screen.getByRole('button', { name: 'Zaloguj się kodem z e-maila' }),
    );

    await title('Sprawdź skrzynkę');
    expect(
      screen.getByText(
        'Jeśli jest konto z tym adresem, wysłaliśmy na niego kod.',
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Załóż konto' }));
    await title('Utwórz hasło');
  });

  it('does not ask for a second e-mail when the person goes back and on again', async () => {
    server({
      '/email/start': [
        json({ next: 'NO_PASSWORD' }),
        json({ next: 'NO_PASSWORD' }),
      ],
      '/email/code': [codeSent(), refused(429, 'EMAIL_SENT_RECENTLY', 50)],
    });
    open();
    await typeAddress();
    await title('Sprawdź skrzynkę');
    await userEvent.click(
      screen.getByRole('link', { name: 'Zmień adres e-mail' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Kontynuuj' }),
    );
    // The code already on its way still works: the same screen again, not an error.
    await title('Sprawdź skrzynkę');
    expect(screen.getByLabelText('Kod')).toBeVisible();
  });
});
