import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { session } from '../src/features/auth/session';
import { forgetSteps } from '../src/features/auth/steps';
import { lobbyApi } from '../src/features/lobby/lobbyApi';
import { validateCredentials } from '../src/features/auth/validation';
import { practiceWorkspace } from './fixtures/practiceWorkspace';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({ file }: { file: { path: string } }) => (
    <textarea aria-label={file.path} />
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  forgetSteps();
  session.logout();
});
/** What the address's screen hands to the next one. */
const typed = { email: 'Test@Example.com', returnTo: '/lobbies' };
function setup(path = '/login/password', state?: unknown) {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const view = render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: path.split('?')[0],
          search: path.includes('?') ? `?${path.split('?')[1]}` : '',
          state: state ?? (path.endsWith('/password') ? typed : undefined),
        },
      ]}
    >
      <App />
    </MemoryRouter>,
  );
  return { fetch, ...view };
}
/** The first screen: the address (typed with spaces around it), then what the server says is next. */
async function continueWithEmail(
  fetch: ReturnType<typeof vi.fn>,
  next: 'PASSWORD' | 'SIGN_UP' = 'PASSWORD',
) {
  fetch.mockResolvedValueOnce(json({ next }));
  await userEvent.type(
    await screen.findByLabelText('E-mail'),
    ' Test@Example.com ',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
  await screen.findByRole('heading', {
    name: next === 'SIGN_UP' ? 'Utwórz hasło' : 'Podaj hasło',
  });
}
function fill(password = 'Password123!') {
  fireEvent.change(screen.getByLabelText('Hasło'), {
    target: { value: password },
  });
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
const profile = {
  id: 17,
  email: 'profile@example.com',
  createdAt: '2026-10-30T00:00:00Z',
  firstName: 'Anna',
  lastName: 'Kowalska',
  studentNumber: null,
};

describe('authenticated local previews', () => {
  it.each(['/dev/tasks', '/dev/workspace'])(
    'requires a session for direct access to %s',
    async (path) => {
      setup(path);
      expect(
        await screen.findByRole('heading', {
          name: 'Zaloguj się lub załóż konto',
        }),
      ).toBeVisible();
      expect(
        screen.queryByRole('link', { name: 'Edytor Java' }),
      ).not.toBeInTheDocument();
    },
  );

  it('can sign in on the local catalog route and enter the example Java task', async () => {
    const { fetch } = setup('/dev/tasks');
    await continueWithEmail(fetch);
    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'test-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json(profile))
      .mockResolvedValueOnce(json(practiceWorkspace));
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    await userEvent.click(
      await screen.findByRole('link', { name: 'Suma elementów' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Suma elementów' }),
    ).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'src/Solution.java' }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('link', { name: 'Wróć do katalogu zadań' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Katalog zadań' }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Wyloguj się' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Wylogować się?' }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Wyloguj się' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Edytor' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});

describe('sign-out screen', () => {
  it('has nothing to ask when nobody is signed in: home', async () => {
    const { fetch } = setup('/logout');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'Wylogować się?' }),
    ).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('auth forms', () => {
  describe.each(['example@localhost', '"much.more unusual"@example.com'])(
    'email address %s',
    (email) => {
      it.each([
        ['/login/password', '/api/auth/login'],
        ['/register/password', '/api/auth/register'],
      ])('submits the address on %s', async (path, endpoint) => {
        const { fetch } = setup(path, { email });
        fetch.mockResolvedValue(json({ code: 'VALIDATION_ERROR' }, 400));
        fill('Password123!');

        await userEvent.click(
          screen.getByRole('button', { name: 'Kontynuuj' }),
        );

        expect(fetch).toHaveBeenCalledExactlyOnceWith(
          endpoint,
          expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({
              email,
              password: 'Password123!',
              // Registering says where to go after confirming the address, and that the terms were accepted.
              ...(endpoint === '/api/auth/register' && {
                returnTo: '/lobbies',
                acceptTerms: true,
              }),
            }),
          }),
        );
      });
    },
  );
  it('validates before sending and focuses the invalid field', async () => {
    const { fetch } = setup('/register');
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(screen.getByText('Podaj adres e-mail.')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });
  it('starts in the password, which "Pokaż hasło" and "Nie pamiętasz hasła?" follow', async () => {
    const user = userEvent.setup();
    const { fetch } = setup('/login');
    await continueWithEmail(fetch);
    // The page takes the focus just after it is drawn.
    await waitFor(() => expect(screen.getByLabelText('Hasło')).toHaveFocus());
    await user.tab();
    expect(screen.getByRole('button', { name: 'Pokaż hasło' })).toHaveFocus();
    await user.tab();
    expect(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    ).toHaveFocus();
  });
  it('tells an empty address, a wrong one and an empty password apart', () => {
    expect(validateCredentials('', '', false)).toEqual({
      email: 'Podaj adres e-mail.',
      password: 'Podaj hasło.',
    });
    expect(validateCredentials('ada', 'x', false).email).toBe(
      'Podaj poprawny adres e-mail.',
    );
    expect(validateCredentials('ada@poczta', 'x', false)).toEqual({});
  });
  it('shows no errors before the first try, then follows the typing after a failed one', async () => {
    const user = userEvent.setup();
    setup('/login');
    const address = screen.getByLabelText('E-mail');

    await user.type(address, 'ada');
    expect(screen.queryByText(/adres e-mail\./)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(screen.getByText('Podaj poprawny adres e-mail.')).toBeVisible();

    await user.clear(address);
    expect(screen.getByText('Podaj adres e-mail.')).toBeVisible();
    await user.type(address, 'ada@poczta.pl');
    expect(screen.queryByText(/adres e-mail\./)).not.toBeInTheDocument();
    expect(address).not.toHaveAttribute('aria-invalid');
  });
  it('tells how long a new password must be until it is', async () => {
    const user = userEvent.setup();
    const { fetch } = setup('/register/password');
    const password = screen.getByLabelText('Hasło');
    expect(password).toHaveAccessibleDescription('Min. 8 znaków');
    await user.type(password, 'krótkie');
    expect(screen.queryByText(/co najmniej/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(
      screen.getByText('Hasło musi mieć co najmniej 8 znaków.'),
    ).toBeVisible();
    expect(password).toHaveFocus();
    await user.type(password, '-8');
    expect(screen.queryByText(/co najmniej/)).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
  it('enforces UTF-8 password limits without imposing registration rules on login', () => {
    expect(
      validateCredentials('x@y.pl', 'ą'.repeat(37), true).password,
    ).toMatch(/najwyżej 72 znaków/);
    expect(validateCredentials('x@y.pl', 'a'.repeat(72), true)).toEqual({});
    expect(validateCredentials('x@y.pl', 'short', true).password).toBeTruthy();
    expect(validateCredentials('x@y.pl', 'short', false)).toEqual({});
  });
  it('registers by email, asks for the code and keeps the lobby invite for after it', async () => {
    const { fetch } = setup('/lobbies/join?code=ABCD1234');
    await continueWithEmail(fetch, 'SIGN_UP');
    fetch.mockResolvedValueOnce(
      json(
        {
          email: 'test@example.com',
          resendAfterSeconds: 60,
          ticket: 'ticket-1',
        },
        202,
      ),
    );
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));

    expect(await screen.findByText('Sprawdź skrzynkę')).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toHaveValue('Test@Example.com');
    expect(screen.getByLabelText('Kod')).toHaveFocus();
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
    expect(session.getAccessToken()).toBeNull();
    const [url, options] = fetch.mock.calls[1];
    expect(url).toBe('/api/auth/register');
    expect(JSON.parse(options.body)).toEqual({
      email: 'Test@Example.com',
      password: 'Password123!',
      returnTo: '/lobbies/join?code=ABCD1234',
      acceptTerms: true,
    });
    expect(options.headers).not.toHaveProperty('Authorization');
    expect(options.headers['Content-Type']).toBe('application/json');
  });
  it('keeps the original lobby invite when the visitor chooses email login', async () => {
    const { fetch } = setup('/lobbies/join?code=ABCD1234');
    await continueWithEmail(fetch);
    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'test-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json(profile));
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));

    expect(await screen.findByLabelText('Kod zaproszenia')).toHaveValue(
      'ABCD1234',
    );
  });
  it('asks for missing profile details on sign-in before continuing to a lobby invitation', async () => {
    const { fetch } = setup('/lobbies/join?code=ABCD1234');
    const user = userEvent.setup();
    await continueWithEmail(fetch);
    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'test-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(
        json({ ...profile, firstName: null, lastName: null }),
      )
      .mockResolvedValueOnce(json(profile));

    fill();
    await user.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    const firstName = await screen.findByLabelText('Imię');
    const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
    await user.click(save);
    expect(firstName).toHaveFocus();
    expect(fetch).toHaveBeenCalledTimes(3);
    await user.type(firstName, profile.firstName);
    await user.type(screen.getByLabelText('Nazwisko'), profile.lastName);
    await user.click(save);

    expect(fetch).toHaveBeenNthCalledWith(
      4,
      '/api/users/me',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          firstName: profile.firstName,
          lastName: profile.lastName,
        }),
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
      }),
    );
    expect(await screen.findByLabelText('Kod zaproszenia')).toHaveValue(
      'ABCD1234',
    );
  });
  it('verifies login with a Bearer token, renders the backend profile and logs out', async () => {
    const { fetch } = setup('/profile');
    await continueWithEmail(fetch);
    fetch.mockClear();
    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'test-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json(profile))
      .mockResolvedValueOnce(json({ content: [], page: { totalPages: 0 } }));
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(
      await screen.findByRole('heading', { name: 'Informacje osobiste' }),
    ).toBeVisible();
    expect(screen.getByText(profile.email)).toBeVisible();
    expect(screen.queryByText('Identyfikator konta')).not.toBeInTheDocument();
    expect(screen.getByText(/października/)).toHaveAttribute(
      'datetime',
      profile.createdAt,
    );
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
    // Signing in keeps the session cookie the server sets (HttpOnly, for /api/auth).
    expect(fetch.mock.calls[0][1].credentials).toBe('same-origin');
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/users/me',
      expect.objectContaining({
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer test-token',
        },
      }),
    );
    expect(session.getAccessToken()).toBe('test-token');
    expect(
      screen.queryByRole('button', { name: 'Powiadomienia — w przygotowaniu' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Hasło')).not.toBeInTheDocument();
    // The token stays in memory only; storage just says a session was opened here.
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.getItem('codelobby.session')).toBe('1');
    expect(localStorage.length).toBe(1);
    const header = within(screen.getByRole('banner'));
    // Work not saved yet waits under the sign-out screen and comes back with "Anuluj".
    const firstName = screen.getByLabelText('Imię');
    await userEvent.clear(firstName);
    await userEvent.type(firstName, 'Ania');
    const logout = header.getByRole('link', { name: 'Wyloguj się' });
    expect(logout).toHaveAttribute('href', '/logout');
    await userEvent.click(logout);
    // Its own screen (the header goes, as when signing in); coming here signs nobody out.
    const asking = screen.getByRole('region', { name: 'Wylogować się?' });
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    // Put aside whole (styles.css: content-visibility), or inert where the browser cannot do that.
    const aside = screen.getByLabelText('Imię').closest('[data-covered]');
    expect(aside).not.toBeNull();
    expect(
      aside!.hasAttribute('inert') ||
        window.CSS.supports('content-visibility', 'hidden'),
    ).toBe(true);
    expect(asking).toHaveTextContent(
      'Zalogowano jako Anna Kowalska profile@example.com',
    );
    expect(document.title).toBe('Wylogowanie — CodeLobby');
    expect(session.getAccessToken()).toBe('test-token');
    await userEvent.click(
      within(asking).getByRole('button', { name: 'Anuluj' }),
    );
    expect(
      screen.queryByRole('heading', { name: 'Wylogować się?' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText('Imię')).toHaveValue('Ania');
    expect(header.getByRole('link', { name: 'Wyloguj się' })).toHaveFocus();
    expect(session.getAccessToken()).toBe('test-token');
    // Escape is "Anuluj" too.
    await userEvent.click(header.getByRole('link', { name: 'Wyloguj się' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.getByLabelText('Imię')).toHaveValue('Ania');
    expect(session.getAccessToken()).toBe('test-token');

    const profileNav = within(
      screen.getByRole('navigation', { name: 'Profil' }),
    );
    expect(profileNav.getAllByRole('link')).toHaveLength(4);
    // The name typed above is not saved: leaving asks first.
    await userEvent.click(
      profileNav.getByRole('link', { name: 'Moje zadania' }),
    );
    // The keyboard is on the button that keeps what was typed.
    expect(screen.getByRole('button', { name: 'Zostań' })).toHaveFocus();
    await userEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Masz niezapisane zmiany' }),
      ).getByRole('button', { name: 'Wyjdź bez zapisywania' }),
    );
    expect(screen.getByRole('heading', { name: 'Moje zadania' })).toBeVisible();
    expect(
      await screen.findByRole('heading', { name: 'Nie masz jeszcze zadań' }),
    ).toBeVisible();
    await userEvent.click(
      header.getByRole('link', { name: 'CodeLobby — strona główna' }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeVisible();
    expect(header.getByRole('link', { name: 'Profil' })).toBeVisible();
    await userEvent.click(header.getByRole('link', { name: 'Wyloguj się' }));
    // A double click signs out once.
    await userEvent.dblClick(
      within(screen.getByRole('region', { name: 'Wylogować się?' })).getByRole(
        'button',
        { name: 'Wyloguj się' },
      ),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeVisible();
    expect(screen.queryByText(profile.email)).not.toBeInTheDocument();
    expect(session.getAccessToken()).toBeNull();
    expect(session.getCurrentUser()).toBeNull();
    expect(localStorage.getItem('codelobby.session')).toBeNull();
    // The server ends the session and drops its cookie.
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    );
  });
  it('names what failed, and says how long to wait after too many tries', async () => {
    const { fetch } = setup();
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'RATE_LIMIT_EXCEEDED' }), {
        status: 429,
        headers: { 'Retry-After': '40' },
      }),
    );
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));

    expect(await screen.findByText('Nie udało się zalogować')).toBeVisible();
    expect(
      screen.getByText(
        'Za dużo prób w krótkim czasie. Spróbuj ponownie za 40 s.',
      ),
    ).toBeVisible();
  });
  it.each([
    [
      () => json({ code: 'INVALID_TOKEN' }, 401),
      /Nie udało się potwierdzić logowania/,
      'anonymous',
    ],
    [
      () => {
        throw new TypeError('network');
      },
      /Nie można połączyć/,
      // The password was right and the cookie is there: only the profile is asked for again.
      'unavailable',
    ],
  ])(
    'lets nobody in when profile verification fails (%#)',
    async (reply, message, status) => {
      const { fetch } = setup();
      fetch
        .mockResolvedValueOnce(
          json({ accessToken: 'test-token', tokenType: 'Bearer' }),
        )
        .mockImplementationOnce(reply);
      fill();
      await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
      expect(await screen.findByText(message)).toBeVisible();
      expect(session.getSnapshot()).toEqual({ status });
      expect(session.getAccessToken()).toBeNull();
      expect(
        screen.queryByRole('link', { name: 'Profil' }),
      ).not.toBeInTheDocument();
      expect(fetch).toHaveBeenCalledTimes(2);
    },
  );
  it.each([
    [401, 'INVALID_CREDENTIALS', 'Nieprawidłowe hasło.'],
    [400, 'VALIDATION_ERROR', /Sprawdź adres e-mail i hasło/],
    [500, 'INTERNAL_SERVER_ERROR', /Serwer jest chwilowo niedostępny/],
  ])(
    'handles %s without exposing server details',
    async (status, code, message) => {
      const { fetch } = setup();
      fetch.mockResolvedValue(
        json(
          { code, message: 'PRIVATE SERVER DETAILS', timestamp: 'now' },
          status,
        ),
      );
      fill();
      await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
      expect(await screen.findByText(message)).toBeVisible();
      expect(
        screen.queryByText('PRIVATE SERVER DETAILS'),
      ).not.toBeInTheDocument();
      expect(session.getAccessToken()).toBeNull();
    },
  );
  it('blocks duplicate requests and allows a manual retry after a network failure', async () => {
    const { fetch } = setup();
    let reject!: (error: Error) => void;
    fetch.mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        }),
    );
    fill();
    const button = screen.getByRole('button', { name: 'Kontynuuj' });
    fireEvent.submit(button.closest('form')!);
    fireEvent.submit(button.closest('form')!);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    await act(async () => reject(new TypeError('network')));
    expect(await screen.findByText(/Nie można połączyć/)).toBeVisible();
    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'retry-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json(profile))
      .mockResolvedValueOnce(json([]));
    await userEvent.click(button);
    expect(
      await screen.findByRole('heading', { name: 'Moje lobby' }),
    ).toBeVisible();
  });
  it('rejects malformed success responses', async () => {
    const { fetch } = setup();
    fetch.mockResolvedValue(json({ password: 'bad' }));
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(await screen.findByText(/nieprawidłową odpowiedź/)).toBeVisible();
    expect(session.getAccessToken()).toBeNull();
  });
  it('restores the session from its cookie when the page opens again', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(json(profile));
    vi.stubGlobal('fetch', fetch);
    await session.login('test-token');

    vi.resetModules();
    const { session: reloaded } = await import('../src/features/auth/session');
    expect(reloaded.getSnapshot()).toEqual({ status: 'initializing' });
    expect(reloaded.getAccessToken()).toBeNull();
    expect(reloaded.getCurrentUser()).toBeNull();

    fetch
      .mockResolvedValueOnce(
        json({ accessToken: 'new-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json(profile));
    await Promise.all([reloaded.restore(), reloaded.restore()]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/auth/refresh',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    );
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/users/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer new-token',
        }),
      }),
    );
    expect(reloaded.getCurrentUser()).toEqual(profile);
    expect(reloaded.getAccessToken()).toBe('new-token');
  });
  it('is asked once when the site asks before its first picture: the page leaves it at that', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(json(profile));
    vi.stubGlobal('fetch', fetch);
    await session.login('test-token');

    vi.resetModules();
    const { session: reloaded } = await import('../src/features/auth/session');
    const { App: Reloaded } = await import('../src/app/App');
    // The server cannot be reached: asked again at once, it would only fail twice in a row.
    fetch.mockRejectedValue(new TypeError('offline'));
    expect(reloaded.restoredEarly()).toBe(false);
    await reloaded.restoreEarly();
    expect(reloaded.restoredEarly()).toBe(true);
    expect(reloaded.getSnapshot()).toEqual({ status: 'unavailable' });
    const asked = fetch.mock.calls.length;
    render(
      <MemoryRouter>
        <Reloaded />
      </MemoryRouter>,
    );
    await new Promise((go) => setTimeout(go, 20));
    expect(fetch).toHaveBeenCalledTimes(asked);
  });
  it('hears late that another tab signed out, and leaves alone who signed in there since', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(json(profile));
    vi.stubGlobal('fetch', fetch);
    await session.login('old-token');
    const other = { ...profile, firstName: 'Ola' };
    fetch.mockImplementation(async (path: string) =>
      json(
        path === '/api/users/me'
          ? other
          : { accessToken: 'new-token', tokenType: 'Bearer' },
      ),
    );
    // Out and in again while this tab slept: both come now, with the flag already set anew.
    for (const newValue of [null, '1'])
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'codelobby.session', newValue }),
      );
    expect(localStorage.getItem('codelobby.session')).toBe('1');
    await waitFor(() => expect(session.getCurrentUser()).toEqual(other));
    // A sign-out with nobody after it is followed.
    localStorage.removeItem('codelobby.session');
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'codelobby.session', newValue: null }),
    );
    expect(session.getSnapshot()).toEqual({ status: 'anonymous' });
  });
  it('asks nothing of the server when no session was opened here', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.resetModules();
    const { session: reloaded } = await import('../src/features/auth/session');

    await reloaded.restore();

    expect(reloaded.getSnapshot()).toEqual({ status: 'anonymous' });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('keeps the session after a network error and ends it when the server says it ended', async () => {
    localStorage.setItem('codelobby.session', '1');
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(json({ code: 'SESSION_EXPIRED' }, 401));
    vi.stubGlobal('fetch', fetch);

    vi.resetModules();
    const { session: reloaded } = await import('../src/features/auth/session');
    await reloaded.restore();
    expect(reloaded.getSnapshot()).toEqual({ status: 'unavailable' });
    expect(reloaded.getCurrentUser()).toBeNull();
    expect(localStorage.getItem('codelobby.session')).toBe('1');

    await reloaded.restore();
    expect(reloaded.getSnapshot()).toEqual({ status: 'anonymous' });
    expect(localStorage.getItem('codelobby.session')).toBeNull();
  });
  it('renews a run-out token once and retries the request with it', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(json(profile));
    vi.stubGlobal('fetch', fetch);
    await session.login('old-token');
    fetch
      .mockResolvedValueOnce(json({ code: 'INVALID_TOKEN' }, 401))
      .mockResolvedValueOnce(
        json({ accessToken: 'new-token', tokenType: 'Bearer' }),
      )
      .mockResolvedValueOnce(json([]));

    await lobbyApi.speedRankings(1, new AbortController().signal);

    const [, rejected, renewal, retried] = fetch.mock.calls;
    expect(rejected![1].headers.Authorization).toBe('Bearer old-token');
    expect(renewal![0]).toBe('/api/auth/refresh');
    expect(retried![1].headers.Authorization).toBe('Bearer new-token');
    expect(session.getAccessToken()).toBe('new-token');
  });
  it('does not restore a session when profile verification finishes after logout', async () => {
    let resolve!: (value: Response) => void;
    const fetch = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((done) => {
            resolve = done;
          }),
      )
      // Signing out tells the server.
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const pending = session.login('test-token');
    expect(session.getSnapshot()).toEqual({ status: 'initializing' });

    session.logout();
    resolve(json(profile));
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(session.getCurrentUser()).toBeNull();
    expect(session.getAccessToken()).toBeNull();
    expect(localStorage.getItem('codelobby.session')).toBeNull();
  });
  it('aborts on navigation and ignores a late successful response', async () => {
    const { fetch } = setup();
    let resolve!: (value: Response) => void;
    fetch.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    await userEvent.click(
      screen.getByRole('link', { name: 'Zmień adres e-mail' }),
    );
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () =>
      resolve(json({ accessToken: 'late-token', tokenType: 'Bearer' })),
    );
    await waitFor(() => expect(session.getAccessToken()).toBeNull());
    expect(
      screen.getByRole('heading', { name: 'Zaloguj się lub załóż konto' }),
    ).toBeVisible();
    // The address waits there, ready to correct.
    expect(screen.getByLabelText('E-mail')).toHaveValue('Test@Example.com');
  });
});
