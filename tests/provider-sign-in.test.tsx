import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The providers are read when the module loads: set them before the app is imported.
vi.hoisted(() => {
  vi.stubEnv('VITE_SIGN_IN_PROVIDERS', 'google,github,microsoft');
});

const left = vi.hoisted(() => ({ urls: [] as string[] }));

vi.mock('../src/features/auth/providerSignIn', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../src/features/auth/providerSignIn')
  >()),
  // The tab would leave for the provider: the test only records where to.
  leaveFor: (url: string) => left.urls.push(url),
}));

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

import { App } from '../src/app/App';
import { session } from '../src/features/auth/session';

afterEach(() => {
  vi.unstubAllGlobals();
  session.logout();
  left.urls.length = 0;
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

const profile = {
  id: 7,
  email: 'ada@example.com',
  createdAt: '2026-12-17T00:00:00Z',
  firstName: 'Ada',
  lastName: 'Nowak',
  studentNumber: null,
};

/** Renders the app at path; responses are what the server answers, in order (set before the page asks). */
function setup(path: string, state?: unknown, responses: Response[] = []) {
  const fetch = vi.fn();
  for (const response of responses) fetch.mockResolvedValueOnce(response);
  fetch.mockResolvedValue(json([]));
  vi.stubGlobal('fetch', fetch);
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: path.split('?')[0],
          search: path.includes('?') ? `?${path.split('?')[1]}` : '',
          state,
        },
      ]}
    >
      <App />
    </MemoryRouter>,
  );
  return fetch;
}

describe('signing in with Google or GitHub', () => {
  it.each([
    ['Google', 'google'],
    ['GitHub', 'github'],
    ['Microsoft', 'microsoft'],
  ])(
    'takes the tab to %s through the backend, with the way back',
    async (name, provider) => {
      const fetch = setup('/login', { returnTo: '/lobbies/join' });

      await userEvent.click(
        screen.getByRole('button', { name: `Kontynuuj z ${name}` }),
      );

      expect(left.urls).toHaveLength(1);
      const url = new URL(left.urls[0]!, window.location.origin);
      expect(url.pathname).toBe(`/api/auth/${provider}/start`);
      expect(url.searchParams.get('origin')).toBe(window.location.origin);
      expect(url.searchParams.get('returnTo')).toBe('/lobbies/join');
      expect(fetch).not.toHaveBeenCalled();
      expect(
        screen.getByRole('button', { name: `Przechodzenie do ${name}…` }),
      ).toBeDisabled();
    },
  );

  it('goes to one provider only, however many clicks, and locks the other ways meanwhile', async () => {
    const user = userEvent.setup();
    setup('/login');

    await user.click(
      screen.getByRole('button', { name: 'Kontynuuj z GitHub' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Przechodzenie do GitHub…' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Kontynuuj z Google' }),
    );
    await user.click(screen.getByRole('button', { name: 'Kontynuuj' }));

    expect(left.urls).toHaveLength(1);
    expect(new URL(left.urls[0]!, window.location.origin).pathname).toBe(
      '/api/auth/github/start',
    );
    expect(
      screen.getByRole('button', { name: 'Kontynuuj z Google' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Kontynuuj' })).toBeDisabled();
    expect(screen.getByLabelText('E-mail')).toBeDisabled();
  });

  it.each(['/login', '/register'])(
    'has the providers, "lub" and the e-mail on one screen (%s)',
    (path) => {
      setup(path);
      const panel = screen.getByRole('region', {
        name: 'Zaloguj się lub załóż konto',
      });
      expect(panel).toHaveTextContent(
        /Kontynuuj z Google.*Kontynuuj z GitHub.*lub.*E-mail.*Kontynuuj.*Regulamin/,
      );
    },
  );

  it.each(['/register', '/login'])(
    'tells the backend from %s that the page said going on accepts the terms',
    async (path) => {
      setup(path);

      await userEvent.click(
        screen.getByRole('button', { name: 'Kontynuuj z Google' }),
      );

      const url = new URL(left.urls[0]!, window.location.origin);
      expect(url.searchParams.get('terms')).toBe('true');
    },
  );

  it('signs in with the one-time code it came back with', async () => {
    const fetch = setup(
      '/login/google?code=once-123&returnTo=%2Flobbies%2Fjoin',
      undefined,
      [json({ accessToken: 'app-token', tokenType: 'Bearer' }), json(profile)],
    );

    expect(screen.getByText('Łączymy się z Google…')).toBeInTheDocument();
    await waitFor(() =>
      expect(session.getCurrentUser()?.email).toBe('ada@example.com'),
    );
    const sessionRequests = fetch.mock.calls.filter(([url]) =>
      String(url).endsWith('/api/auth/google/session'),
    );
    expect(sessionRequests).toHaveLength(1);
    expect(JSON.parse(sessionRequests[0]![1].body)).toEqual({
      code: 'once-123',
    });
  });

  it('leaves the window dark for a quick answer, and shows a panel only when it is slow', async () => {
    let answer: (response: Response) => void = () => undefined;
    const fetch = vi.fn(() => new Promise<Response>((come) => (answer = come)));
    vi.stubGlobal('fetch', fetch);
    render(
      <MemoryRouter initialEntries={['/login/google?code=one-time']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Łączymy się z Google',
    );
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(
      await screen.findByRole('heading', { name: 'Kończymy logowanie' }),
    ).toBeVisible();
    answer(json({}, 401));
  });

  it('goes back to the sign-in page when the code no longer works', async () => {
    setup('/login/github?code=used', undefined, [
      json({ code: 'SIGN_IN_CODE_INVALID', message: 'expired' }, 401),
    ]);

    expect(
      await screen.findByText(
        'Logowanie przez GitHub wygasło albo zostało przerwane. Spróbuj ponownie.',
      ),
    ).toBeVisible();
    expect(session.getCurrentUser()).toBeNull();
  });

  it.each([
    ['google', 'email', 'Konto Google nie ma potwierdzonego adresu e-mail.'],
    [
      'github',
      'failed',
      'Nie udało się zalogować przez GitHub. Spróbuj ponownie.',
    ],
  ])(
    'explains why %s did not sign in (%s)',
    async (provider, error, message) => {
      setup(`/login?provider=${provider}&error=${error}`);

      expect(await screen.findByText(message)).toBeVisible();
    },
  );

  it('explains that the address belongs to another account of the provider', () => {
    setup('/login?provider=google&error=other-account');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ten adres e-mail jest już połączony z innym kontem Google. Zaloguj się tamtym kontem albo adresem e-mail.',
    );
  });

  it('says nothing when the person cancelled at the provider', () => {
    setup('/login?provider=google&error=cancelled');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
