import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { session } from '../src/features/auth/session';
import { forgetAddressWaits } from '../src/features/auth/addressWait';
import { forgetSteps } from '../src/features/auth/steps';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  session.logout();
  forgetAddressWaits();
  forgetSteps();
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

const profile = {
  id: 7,
  email: 'ada@poczta.pl',
  createdAt: '2026-12-17T00:00:00Z',
  firstName: 'Ada',
  lastName: 'Nowak',
  studentNumber: null,
  academic: null,
};

/** Renders the app at path; responses answer the requests in order (then empty lists). */
function setup(path: string, responses: Response[] = [], state?: unknown) {
  const fetch = vi.fn();
  for (const response of responses) fetch.mockResolvedValueOnce(response);
  fetch.mockResolvedValue(json([]));
  vi.stubGlobal('fetch', fetch);
  const [pathname, search] = path.split('?');
  render(
    <MemoryRouter
      initialEntries={[{ pathname, search: search ? `?${search}` : '', state }]}
    >
      <App />
    </MemoryRouter>,
  );
  return fetch;
}

const calls = (fetch: ReturnType<typeof vi.fn>, path: string) =>
  fetch.mock.calls.filter(([url]) => String(url) === path);

describe('confirming the address with the link from the e-mail', () => {
  it('signs in and goes where the person was going', async () => {
    const fetch = setup('/verify-email?token=link-1', [
      json({
        accessToken: 'app-token',
        tokenType: 'Bearer',
        returnTo: '/lobbies/join?code=ABCD1234',
      }),
      json(profile),
    ]);

    expect(await screen.findByLabelText('Kod zaproszenia')).toHaveValue(
      'ABCD1234',
    );
    expect(session.getAccessToken()).toBe('app-token');
    const [confirm] = calls(fetch, '/api/auth/email/verify');
    expect(JSON.parse(confirm![1].body)).toEqual({ token: 'link-1' });
    expect(calls(fetch, '/api/auth/email/verify')).toHaveLength(1);
  });

  it('keeps the person signed in when only the profile did not come', async () => {
    const user = userEvent.setup();
    const fetch = setup('/verify-email?token=link-2', [
      json({ accessToken: 'app-token', tokenType: 'Bearer', returnTo: null }),
      json({ code: 'INTERNAL_SERVER_ERROR' }, 503),
      // „Spróbuj ponownie”: the session from the cookie, and the profile this time.
      json({ accessToken: 'next-token', tokenType: 'Bearer' }),
      json(profile),
    ]);
    // The link is used up: the page asks for what is missing, not for another link.
    await user.click(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    );
    await waitFor(() => expect(session.getAccessToken()).toBe('next-token'));
    expect(calls(fetch, '/api/auth/email/verify')).toHaveLength(1);
    expect(screen.queryByText('Ten link już nie działa')).toBeNull();
  });

  it('signs in where AbortSignal.any is not there yet (Safari before 17.4)', async () => {
    const any = AbortSignal.any;
    // @ts-expect-error an older browser
    AbortSignal.any = undefined;
    try {
      setup('/verify-email?token=link-3', [
        json({ accessToken: 'app-token', tokenType: 'Bearer', returnTo: null }),
        json(profile),
      ]);
      await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
      expect(session.getSnapshot().status).toBe('authenticated');
    } finally {
      AbortSignal.any = any;
    }
  });

  it('says that the address belongs to another account', async () => {
    setup('/verify-email?token=taken', [
      json({ code: 'EMAIL_ALREADY_EXISTS' }, 409),
    ]);
    expect(
      await screen.findByText(
        'Ten adres e-mail jest już używany przez inne konto.',
      ),
    ).toBeVisible();
    expect(screen.queryByText('Ten link już nie działa')).toBeNull();
  });

  it('says when the link expired or was already used', async () => {
    setup('/verify-email?token=used', [
      json({ code: 'EMAIL_LINK_INVALID', message: 'no' }, 400),
    ]);

    expect(
      await screen.findByText(/Link wygasł albo został już użyty/),
    ).toBeVisible();
    expect(
      screen
        .getAllByRole('link', { name: 'Zaloguj się' })
        .map((link) => link.getAttribute('href')),
    ).toContain('/login');
    // A change of address waits on the account that has the old one: not a reason for a new account.
    expect(screen.getByText(/zaloguj się dotychczasowym/)).toBeVisible();
    // Opened a second time, it has changed the address already.
    expect(
      screen.getByText(/adres konta jest już zmieniony, zaloguj się nowym/),
    ).toBeVisible();
    expect(session.getAccessToken()).toBeNull();
  });
});

describe('signing in before confirming the address', () => {
  it('sends a new code at once and asks for it', async () => {
    const user = userEvent.setup();
    const fetch = setup(
      '/login/password',
      [
        json({ code: 'EMAIL_NOT_VERIFIED', message: 'no' }, 403),
        json(
          { email: 'ada@poczta.pl', resendAfterSeconds: 60, ticket: 't-1' },
          202,
        ),
      ],
      { email: 'ada@poczta.pl' },
    );

    await user.type(screen.getByLabelText('Hasło'), 'Haslo-1234');
    await user.click(screen.getByRole('button', { name: 'Kontynuuj' }));

    expect(await screen.findByText('Sprawdź skrzynkę')).toBeVisible();
    expect(screen.getByLabelText('Kod')).toHaveFocus();
    const [again] = calls(fetch, '/api/auth/register');
    expect(JSON.parse(again![1].body)).toEqual({
      email: 'ada@poczta.pl',
      password: 'Haslo-1234',
      returnTo: '/lobbies',
    });
  });
});

describe('a new password by e-mail', () => {
  it('asks for the link from the sign-in page', async () => {
    const user = userEvent.setup();
    const fetch = setup(
      '/login/password',
      [json({ resendAfterSeconds: 60 }, 202)],
      { email: 'ada@poczta.pl', returnTo: '/lobbies/join?code=ABCD1234' },
    );
    await user.click(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    );
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    expect(await screen.findByText('Sprawdź skrzynkę')).toBeVisible();
    expect(
      screen.getByText(
        'Jeśli konto z tym adresem istnieje, wysłaliśmy na niego link do nowego hasła.',
      ),
    ).toBeVisible();
    // The link remembers the invitation, whatever device it is opened on.
    const [forgot] = calls(fetch, '/api/auth/password/forgot');
    expect(JSON.parse(forgot![1].body)).toEqual({
      email: 'ada@poczta.pl',
      returnTo: '/lobbies/join?code=ABCD1234',
    });
  });

  it('confirms the link on one screen: one title, the address, the time it works', async () => {
    const user = userEvent.setup();
    setup('/reset-password', [json({ resendAfterSeconds: 60 }, 202)]);

    await user.type(screen.getByLabelText('E-mail'), 'ada@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Sprawdź skrzynkę',
      }),
    ).toBeVisible();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('readonly');
    expect(
      screen.getByText('Link działa godzinę. Sprawdź też folder Spam.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
    expect(
      screen.getByRole('link', { name: 'Wróć do logowania' }),
    ).toBeVisible();

    // "Zmień": the form again, with the address kept and ready to correct.
    await user.click(
      screen.getByRole('button', { name: 'Zmień adres e-mail' }),
    );
    const address = await screen.findByLabelText('E-mail');
    expect(address).toHaveValue('ada@poczta.pl');
    expect(address).toHaveFocus();
  });

  it('says at the field that the address is wrong when the server refuses it', async () => {
    const user = userEvent.setup();
    setup('/reset-password', [json({ code: 'VALIDATION_ERROR' }, 400)]);
    await user.type(screen.getByLabelText('E-mail'), 'jan..k@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    expect(
      await screen.findByText('Podaj poprawny adres e-mail.'),
    ).toBeVisible();
    expect(screen.queryByText(/Nie udało się/)).toBeNull();
    const address = screen.getByLabelText('E-mail');
    expect(address).toBeInvalid();
    expect(address).toHaveFocus();
  });

  it('keeps the wait with the address: "Zmień" does not start it over', async () => {
    const user = userEvent.setup();
    const fetch = setup('/reset-password', [
      json({ resendAfterSeconds: 60 }, 202),
    ]);
    await user.type(screen.getByLabelText('E-mail'), 'ada@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));
    await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' });
    await user.click(
      screen.getByRole('button', { name: 'Zmień adres e-mail' }),
    );

    // The same address: it still waits, and pressing Enter in the field sends nothing.
    expect(
      await screen.findByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
    await user.type(screen.getByLabelText('E-mail'), '{Enter}');
    expect(calls(fetch, '/api/auth/password/forgot')).toHaveLength(1);

    // Another address may go at once.
    const address = screen.getByLabelText('E-mail');
    await user.clear(address);
    await user.type(address, 'ola@poczta.pl');
    expect(
      await screen.findByRole('button', { name: 'Wyślij link' }),
    ).toBeEnabled();

    // Back to the first one (in other letters): its own wait again, not a new one.
    await user.clear(address);
    await user.type(address, 'ADA@poczta.pl');
    expect(
      await screen.findByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
  });

  it('keeps the wait when the person goes to log in and comes back', async () => {
    const user = userEvent.setup();
    setup('/reset-password', [json({ resendAfterSeconds: 60 }, 202)], {
      email: 'ada@poczta.pl',
    });
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));
    await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' });

    // Asked from the password's screen: back to it, the address still there.
    await user.click(screen.getByRole('link', { name: 'Wróć do logowania' }));
    await user.click(
      await screen.findByRole('link', { name: 'Nie pamiętasz hasła?' }),
    );

    expect(await screen.findByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za \d+ s/ }),
    ).toBeDisabled();
  });

  it('learns a wait it did not know from the server (another tab, a reloaded page)', async () => {
    const user = userEvent.setup();
    setup('/reset-password', [
      new Response(
        JSON.stringify({ code: 'EMAIL_SENT_RECENTLY', message: 'Wait' }),
        { status: 429, headers: { 'Retry-After': '42' } },
      ),
    ]);
    await user.type(screen.getByLabelText('E-mail'), 'ada@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    // Not an error: where the link went, and the rest of the server's minute.
    expect(
      await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Wyślij ponownie za 4[12] s/ }),
    ).toBeDisabled();
    expect(screen.queryByText('Spróbuj ponownie')).not.toBeInTheDocument();
  });

  it('says how long to wait when one network asked for too many links', async () => {
    const user = userEvent.setup();
    setup('/reset-password', [
      new Response(
        JSON.stringify({ code: 'RATE_LIMIT_EXCEEDED', message: 'Too many' }),
        { status: 429, headers: { 'Retry-After': '600' } },
      ),
    ]);
    await user.type(screen.getByLabelText('E-mail'), 'ada@poczta.pl');
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    expect(
      await screen.findByText(
        'Za dużo prób w krótkim czasie. Spróbuj ponownie za 10 min.',
      ),
    ).toBeVisible();
    // The form stays (the limit is the network's, not this address's).
    expect(screen.getByRole('button', { name: 'Wyślij link' })).toBeEnabled();
  });

  it('does not blame the link when the server cannot be reached, and tries it again', async () => {
    const user = userEvent.setup();
    const fetch = setup('/verify-email?token=later-1', [
      json({ code: 'INTERNAL_SERVER_ERROR' }, 503),
      json({ accessToken: 'app-token', tokenType: 'Bearer', returnTo: null }),
      json(profile),
    ]);
    expect(
      await screen.findByText('Nie udało się potwierdzić adresu'),
    ).toBeVisible();
    expect(screen.queryByText('Ten link już nie działa')).toBeNull();
    // One of the sign-in screens: without the site's header.
    expect(screen.queryByRole('banner')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await waitFor(() =>
      expect(calls(fetch, '/api/auth/email/verify')).toHaveLength(2),
    );
    await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
  });

  it('goes on from the new password to where the person was going', async () => {
    const user = userEvent.setup();
    setup('/reset-password?token=reset-2', [
      json({
        accessToken: 'app-token',
        tokenType: 'Bearer',
        returnTo: '/lobbies/join?code=ABCD1234',
      }),
      json(profile),
    ]);
    await user.type(screen.getByLabelText('Nowe hasło'), 'Nowe-haslo-1{Enter}');

    expect(await screen.findByLabelText('Kod zaproszenia')).toHaveValue(
      'ABCD1234',
    );
  });

  it('sets the new password from the link and signs in', async () => {
    const user = userEvent.setup();
    const fetch = setup('/reset-password?token=reset-1', [
      json({ accessToken: 'app-token', tokenType: 'Bearer', returnTo: null }),
      json(profile),
    ]);

    await user.type(
      screen.getByLabelText('Nowe hasło', { selector: 'input' }),
      'krótkie',
    );
    await user.click(
      screen.getByRole('button', { name: 'Ustaw hasło i zaloguj się' }),
    );
    expect(
      screen.getByText('Hasło musi mieć co najmniej 8 znaków.'),
    ).toBeVisible();
    expect(calls(fetch, '/api/auth/password/reset')).toHaveLength(0);

    await user.type(
      screen.getByLabelText('Nowe hasło', { selector: 'input' }),
      '-i-dluzsze',
    );
    await user.click(
      screen.getByRole('button', { name: 'Ustaw hasło i zaloguj się' }),
    );

    await waitFor(() => expect(session.getAccessToken()).toBe('app-token'));
    const [reset] = calls(fetch, '/api/auth/password/reset');
    expect(JSON.parse(reset![1].body)).toEqual({
      token: 'reset-1',
      password: 'krótkie-i-dluzsze',
    });
  });

  it('says that the password may be set when the answer to the try before was lost', async () => {
    const user = userEvent.setup();
    setup('/reset-password?token=reset-1', [
      json({ code: 'INTERNAL_SERVER_ERROR', message: 'no' }, 502),
      json({ code: 'EMAIL_LINK_INVALID', message: 'no' }, 400),
    ]);

    await user.type(
      screen.getByLabelText('Nowe hasło', { selector: 'input' }),
      'Nowe-haslo-1',
    );
    const send = () =>
      user.click(
        screen.getByRole('button', { name: 'Ustaw hasło i zaloguj się' }),
      );
    await send();
    await screen.findByText(/Nie można połączyć się z serwerem/);
    await send();

    expect(
      await screen.findByText('Hasło mogło już zostać zmienione'),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Zaloguj się nowym hasłem' }),
    ).toHaveAttribute('href', '/login');
    expect(
      screen.getByRole('link', { name: 'wyślij nowy link' }),
    ).toBeVisible();
  });

  it('says when the password link no longer works', async () => {
    const user = userEvent.setup();
    setup('/reset-password?token=old', [
      json({ code: 'EMAIL_LINK_INVALID', message: 'no' }, 400),
    ]);

    await user.type(
      screen.getByLabelText('Nowe hasło', { selector: 'input' }),
      'Nowe-haslo-1',
    );
    await user.click(
      screen.getByRole('button', { name: 'Ustaw hasło i zaloguj się' }),
    );

    expect(
      await screen.findByText(/Link wygasł albo został już użyty/),
    ).toBeVisible();
    expect(session.getAccessToken()).toBeNull();

    // The same address without the used up code: the form that asks for a new link.
    await user.click(screen.getByRole('link', { name: 'Wyślij nowy link' }));
    expect(
      await screen.findByRole('button', { name: 'Wyślij link' }),
    ).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toBeVisible();
  });
});
