import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { session } from '../src/features/auth/session';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  session.logout();
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

const profile = {
  id: 17,
  email: 'anna@example.com',
  createdAt: '2026-10-30T00:00:00Z',
  firstName: 'Anna',
  lastName: 'Kowalska',
  studentNumber: null as string | null,
  academic: null as null | {
    email: string;
    institution: string | null;
    student: boolean;
    verifiedAt: string;
  },
};

const pwr = {
  email: '123456@student.pwr.edu.pl',
  institution: 'Politechnika Wrocławska',
  student: true,
  verifiedAt: '2026-12-17T08:00:00Z',
};

/**
 * A category of the profile of a signed-in person (Informacje osobiste unless another is given);
 * responses answer the requests after the profile.
 */
async function openProfile(user: typeof profile, ...responses: Response[]) {
  return openAt('/profile', 'Informacje osobiste', user, ...responses);
}

const devices = [
  {
    id: 12,
    device: 'Chrome, Windows',
    createdAt: '2026-12-20T08:00:00Z',
    lastUsedAt: '2026-12-29T09:00:00Z',
    current: true,
  },
  {
    id: 9,
    device: 'Safari, iPhone',
    createdAt: '2026-12-18T08:00:00Z',
    lastUsedAt: '2026-12-27T17:30:00Z',
    current: false,
  },
];

async function openAt(
  path: string,
  heading: string,
  user: typeof profile,
  ...responses: Response[]
) {
  const answers = [json(user), ...responses];
  // The list of devices is asked for beside whatever the test is about.
  const fetch = vi.fn(async (asked: string, init?: RequestInit) => {
    if (asked === '/api/auth/sessions') return json(devices);
    if (asked.startsWith('/api/auth/sessions/') && init?.method === 'DELETE')
      return new Response(null, { status: 204 });
    return answers.shift() ?? json([]);
  });
  vi.stubGlobal('fetch', fetch);
  await session.login('token-17');
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { level: 1, name: heading });
  return fetch;
}

/** A read-only fact of the profile (from the verified university address), by its label. */
function row(label: string) {
  const term = screen.getByText(label, { selector: 'dt' });
  return within(term.parentElement!);
}

describe('university and student number on the profile', () => {
  it('shows them read from the verified university address', async () => {
    await openProfile({ ...profile, studentNumber: '123456', academic: pwr });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Dane uczelniane' }),
    ).toBeVisible();
    expect(row('Uczelnia').getByText('Politechnika Wrocławska')).toBeVisible();
    expect(row('Rola').getByText('Student')).toBeVisible();
    expect(
      row('Adres uczelniany').getByText('123456@student.pwr.edu.pl'),
    ).toBeVisible();
    expect(row('Numer indeksu').getByText('123456')).toBeVisible();
    expect(
      row('Numer indeksu').getByText('Widoczny dla prowadzącego lobby.'),
    ).toBeVisible();
  });

  it('cannot be typed in: without a university address they wait for one', async () => {
    await openProfile(profile);

    expect(row('Uczelnia').getByText('Nie potwierdzono')).toBeVisible();
    expect(
      row('Uczelnia').getByRole('link', { name: 'zmienisz adres konta' }),
    ).toHaveAttribute('href', '/profile/account/email');
    expect(screen.queryByText('Rola', { selector: 'dt' })).toBeNull();
    expect(row('Numer indeksu').getByText('—')).toBeVisible();
    expect(screen.queryByLabelText(/Numer indeksu/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: /uczelni/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Wyślij kod' }),
    ).not.toBeInTheDocument();
  });

  it('saves only the name', async () => {
    const user = userEvent.setup();
    const fetch = await openProfile(
      { ...profile, studentNumber: '123456', academic: pwr },
      json({
        ...profile,
        firstName: 'Ania',
        studentNumber: '123456',
        academic: pwr,
      }),
    );

    const firstName = screen.getByLabelText('Imię');
    const button = screen.getByRole('button', { name: 'Zapisz zmiany' });
    const status = within(
      screen.getByRole('region', { name: 'Imię i nazwisko' }),
    ).getByRole('status');
    // Nothing changed: at rest, and nothing said.
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-state', 'idle');
    // At rest its spinner stands (it turns only while it can be seen).
    expect(button).not.toHaveAttribute('data-spinning');
    expect(status).toBeEmptyDOMElement();
    await user.clear(firstName);
    await user.type(firstName, 'Ania');
    expect(button).toBeEnabled();
    await user.click(button);

    // Shown by the button itself ("Zapisano"), said to a screen reader by the status; the badge
    // has the new name.
    expect(
      await within(status).findByText('Zapisano zmiany'),
    ).toBeInTheDocument();
    expect(button).toHaveAttribute('data-state', 'done');
    // The spinner goes on turning while the busy words fade out.
    expect(button).toHaveAttribute('data-spinning');
    expect(button).toHaveAccessibleName('Zapisano');
    expect(button).toBeDisabled();
    expect(screen.getByText('Ania Kowalska')).toBeVisible();
    // A moment later it is back at rest, nothing said.
    await waitFor(() => expect(button).toHaveAttribute('data-state', 'idle'), {
      timeout: 3000,
    });
    expect(button).toHaveAccessibleName('Zapisz zmiany');
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('data-spinning');
    expect(status).toBeEmptyDOMElement();
    // Typing again makes it a button to press at once.
    await user.type(firstName, 'a');
    expect(button).toHaveAttribute('data-state', 'idle');
    expect(button).toBeEnabled();
    const [save] = fetch.mock.calls.filter(
      ([url, init]) =>
        String(url).endsWith('/api/users/me') && init?.method === 'POST',
    );
    expect(JSON.parse(save![1]!.body as string)).toEqual({
      firstName: 'Ania',
      lastName: 'Kowalska',
    });
    expect(row('Numer indeksu').getByText('123456')).toBeVisible();
  });
});

describe('saving the name when the server fails', () => {
  it('keeps what was typed and says so by the button', async () => {
    const user = userEvent.setup();
    await openProfile(profile, json({ code: 'UNEXPECTED' }, 500));

    const firstName = screen.getByLabelText('Imię');
    await user.clear(firstName);
    await user.type(firstName, 'Ania');
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

    const status = within(
      screen.getByRole('region', { name: 'Imię i nazwisko' }),
    ).getByRole('status');
    expect(
      await within(status).findByText(
        'Nie udało się zapisać danych. Spróbuj ponownie.',
      ),
    ).toBeVisible();
    expect(firstName).toHaveValue('Ania');
    expect(screen.getByLabelText('Nazwisko')).toHaveValue('Kowalska');
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeEnabled();
    // The badge keeps the saved name.
    expect(screen.getByText('Anna Kowalska')).toBeVisible();
  });
});

describe('managing the account on the profile', () => {
  const calls = (fetch: ReturnType<typeof vi.fn>, path: string) =>
    fetch.mock.calls.filter(([url]) => String(url).endsWith(path));

  it('has four categories, each a page of its own, under the person', async () => {
    const user = userEvent.setup();
    await openProfile({ ...profile, studentNumber: '123456', academic: pwr });

    // The person over the title, then the switch between the four categories.
    expect(screen.getByText('Anna Kowalska')).toBeVisible();
    expect(screen.getAllByText('Student')[0]).toBeVisible();
    const nav = within(screen.getByRole('navigation', { name: 'Profil' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      ' Informacje osobiste',
      ' Konto i bezpieczeństwo',
      ' Dane i prywatność',
      ' Moje zadania',
    ]);
    expect(
      nav.getByRole('link', { name: 'Informacje osobiste' }),
    ).toHaveAttribute('aria-current', 'page');
    await user.click(nav.getByRole('link', { name: 'Konto i bezpieczeństwo' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();
    expect(
      nav.getByRole('link', { name: 'Konto i bezpieczeństwo' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      nav.getByRole('link', { name: 'Informacje osobiste' }),
    ).not.toHaveAttribute('aria-current');
    expect(screen.getByText(profile.email, { selector: 'p' })).toBeVisible();
    // The page stays where it was scrolled, the focus on the switch: no jump to the top.
    vi.mocked(window.scrollTo).mockClear();
    const privacy = nav.getByRole('link', { name: 'Dane i prywatność' });
    await user.click(privacy);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Dane i prywatność' }),
    ).toBeVisible();
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(privacy).toHaveFocus();
  });

  it('asks before leaving a changed name unsaved', async () => {
    const user = userEvent.setup();
    await openProfile(profile);

    const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText('Imię'), 'a');
    expect(save).toBeEnabled();
    const nav = within(screen.getByRole('navigation', { name: 'Profil' }));
    await user.click(nav.getByRole('link', { name: 'Konto i bezpieczeństwo' }));

    const asking = within(
      screen.getByRole('dialog', { name: 'Masz niezapisane zmiany' }),
    );
    await user.click(asking.getByRole('button', { name: 'Zostań' }));
    expect(screen.getByLabelText('Imię')).toHaveValue('Annaa');
    await user.click(nav.getByRole('link', { name: 'Konto i bezpieczeństwo' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Masz niezapisane zmiany' }),
      ).getByRole('button', { name: 'Wyjdź bez zapisywania' }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();
  });

  it('changes the address on its own screen, asking for the password', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      profile,
      json({ code: 'PASSWORD_INCORRECT', message: 'no' }, 403),
      json({ email: 'anna.nowa@example.com', resendAfterSeconds: 60 }, 202),
    );

    await user.click(screen.getByRole('link', { name: 'Zmień e-mail' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Zmień adres e-mail' }),
    ).toBeVisible();
    // A screen of the sign-in family: no header.
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    await user.type(
      screen.getByLabelText('Nowy adres e-mail'),
      'anna.nowa@example.com',
    );
    await user.type(screen.getByLabelText('Obecne hasło'), 'zle');
    await user.click(
      screen.getByRole('button', { name: 'Wyślij link potwierdzający' }),
    );
    expect(await screen.findByText('Nieprawidłowe hasło.')).toBeVisible();
    // A refused password is no reason to sign out.
    expect(session.getCurrentUser()).not.toBeNull();

    await user.clear(screen.getByLabelText('Obecne hasło'));
    await user.type(screen.getByLabelText('Obecne hasło'), 'Haslo-1234');
    await user.click(
      screen.getByRole('button', { name: 'Wyślij link potwierdzający' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' }),
    ).toBeVisible();
    expect(screen.getByText('anna.nowa@example.com')).toBeVisible();
    const [, sent] = calls(fetch, '/api/users/me/email');
    expect(JSON.parse(sent![1].body)).toEqual({
      email: 'anna.nowa@example.com',
      password: 'Haslo-1234',
    });
    await user.click(screen.getByRole('button', { name: 'Wróć do ustawień' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();
  });

  it('says of a refused link of a change that it is the account’s wait, not the address’s', async () => {
    const user = userEvent.setup();
    await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      profile,
      new Response(JSON.stringify({ code: 'EMAIL_SENT_RECENTLY' }), {
        status: 429,
        headers: { 'Retry-After': '40' },
      }),
    );
    await user.click(screen.getByRole('link', { name: 'Zmień e-mail' }));
    // Before anything is sent: what the change means for signing in.
    expect(screen.getByText(/Potem zalogujesz się nowym/)).toBeVisible();
    await user.type(
      screen.getByLabelText('Nowy adres e-mail'),
      'anna.nowa@example.com',
    );
    await user.type(screen.getByLabelText('Obecne hasło'), 'Haslo-1234');
    await user.click(
      screen.getByRole('button', { name: 'Wyślij link potwierdzający' }),
    );
    expect(
      await screen.findByText(
        'Poprzedni link wysłaliśmy przed chwilą. Kolejny, także na inny adres, możesz wysłać za 40 s.',
      ),
    ).toBeVisible();
  });

  it('shows where the account is signed in, and signs out another device', async () => {
    const user = userEvent.setup();
    const fetch = await openAt('/profile/account', 'Konto i bezpieczeństwo', {
      ...profile,
      signInMethods: ['PASSWORD', 'GITHUB'],
    } as typeof profile);

    expect(await screen.findByText('Chrome, Windows')).toBeVisible();
    expect(screen.getByText('To urządzenie')).toBeVisible();
    // This one is left by „Wyloguj się”, not from the list.
    expect(
      screen.queryByRole('button', { name: 'Wyloguj: Chrome, Windows' }),
    ).toBeNull();
    expect(screen.getByText('Hasło, GitHub, kod z e-maila')).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Wyloguj: Safari, iPhone' }),
    );
    expect(calls(fetch, '/api/auth/sessions/9')).toHaveLength(0);
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Wylogować to urządzenie?' }),
      ).getByRole('button', { name: 'Wyloguj' }),
    );
    expect(
      await screen.findByText('Wylogowano: Safari, iPhone.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Safari, iPhone')).toBeNull();
    const [ended] = calls(fetch, '/api/auth/sessions/9');
    // The session cookie goes with it: the server must know which device asks.
    expect(ended![1]).toMatchObject({
      method: 'DELETE',
      credentials: 'same-origin',
    });
  });

  it('changes the password and keeps this device signed in', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      profile,
      json({ accessToken: 'token-after', tokenType: 'Bearer' }),
    );

    await user.click(screen.getByRole('link', { name: 'Zmień hasło' }));
    await user.type(screen.getByLabelText('Obecne hasło'), 'Haslo-1234');
    await user.type(screen.getByLabelText('Nowe hasło'), 'Nowe-haslo-1');
    await user.click(screen.getByRole('button', { name: 'Zmień hasło' }));

    // Back on its category, which says how it went.
    expect(
      await screen.findByText(
        'Hasło zostało zmienione. Wylogowaliśmy Cię na pozostałych urządzeniach.',
      ),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();
    const [change] = calls(fetch, '/api/auth/password/change');
    expect(change![1]).toMatchObject({ credentials: 'same-origin' });
    expect(JSON.parse(change![1].body)).toEqual({
      currentPassword: 'Haslo-1234',
      newPassword: 'Nowe-haslo-1',
    });
    expect(session.getAccessToken()).toBe('token-after');
  });

  it('goes back to the category with Anuluj and with Escape', async () => {
    const user = userEvent.setup();
    await openAt('/profile/account', 'Konto i bezpieczeństwo', profile);

    await user.click(screen.getByRole('link', { name: 'Zmień hasło' }));
    await user.click(screen.getByRole('button', { name: 'Anuluj' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();

    await user.click(
      screen.getByRole('link', { name: 'Wyloguj ze wszystkich urządzeń' }),
    );
    expect(
      screen.getByRole('heading', {
        name: 'Wylogować się ze wszystkich urządzeń?',
      }),
    ).toBeVisible();
    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Konto i bezpieczeństwo' }),
    ).toBeVisible();
    expect(session.getCurrentUser()).not.toBeNull();
  });

  it('lets an account from Google set its first password by e-mail', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      { ...profile, hasPassword: false } as typeof profile,
      json({ resendAfterSeconds: 60 }, 202),
    );

    expect(screen.getByText('Nie ustawiono')).toBeVisible();
    expect(screen.getByText(/^Logujesz się przez/)).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Ustaw hasło' }));
    expect(screen.getByRole('heading', { name: 'Ustaw hasło' })).toBeVisible();
    expect(screen.getByText(/Ustaw hasło, aby logować się/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));

    expect(
      await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' }),
    ).toBeVisible();
    const [forgot] = calls(fetch, '/api/auth/password/forgot');
    expect(JSON.parse(forgot![1].body)).toEqual({ email: profile.email });
  });

  it('asks before sending a link for a forgotten password', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      profile,
      json({ resendAfterSeconds: 60 }, 202),
    );

    await user.click(screen.getByRole('link', { name: 'Zmień hasło' }));
    await user.click(
      screen.getByRole('button', { name: 'Nie pamiętasz hasła?' }),
    );
    // Its own step, nothing sent yet; "Wróć" goes back to the form.
    expect(
      screen.getByRole('heading', { name: 'Ustaw nowe hasło' }),
    ).toBeVisible();
    expect(calls(fetch, '/api/auth/password/forgot')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(screen.getByRole('heading', { name: 'Zmień hasło' })).toBeVisible();
    expect(screen.getByLabelText('Obecne hasło')).toBeEnabled();

    await user.click(
      screen.getByRole('button', { name: 'Nie pamiętasz hasła?' }),
    );
    await user.click(screen.getByRole('button', { name: 'Wyślij link' }));
    expect(
      await screen.findByRole('heading', { name: 'Sprawdź skrzynkę' }),
    ).toBeVisible();
    const [forgot] = calls(fetch, '/api/auth/password/forgot');
    expect(JSON.parse(forgot![1].body)).toEqual({ email: profile.email });
  });

  it('downloads a copy of the data as a JSON file at once', async () => {
    const user = userEvent.setup();
    const created = vi.fn(() => 'blob:dane');
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: created,
        revokeObjectURL: vi.fn(),
      }),
    );
    const fetch = await openAt(
      '/profile/privacy',
      'Dane i prywatność',
      profile,
      json({ account: { email: profile.email }, lobbies: [] }),
    );

    await user.click(screen.getByRole('button', { name: 'Pobierz dane' }));

    // The button shows it ("Pobrano"); a screen reader hears what the page knows: the file made
    // and handed to the browser.
    expect(
      await screen.findByText(
        /^Pobrano plik codelobby-dane-\d{4}-\d{2}-\d{2}\.json\.$/,
      ),
    ).toHaveAttribute('role', 'status');
    expect(screen.getByRole('button', { name: 'Pobrano' })).toHaveAttribute(
      'data-state',
      'done',
    );
    expect(calls(fetch, '/api/users/me/export')).toHaveLength(1);
    expect(created).toHaveBeenCalledOnce();
  });

  it('deletes the account after typing the address and the password', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/privacy',
      'Dane i prywatność',
      profile,
      new Response(null, { status: 204 }),
    );

    await user.click(screen.getByRole('link', { name: 'Usuń konto' }));
    expect(
      screen.getByRole('heading', { name: 'Usunąć konto?' }),
    ).toBeVisible();
    await user.type(
      screen.getByLabelText('Aby potwierdzić, wpisz adres e-mail konta'),
      'inny@example.com',
    );
    await user.click(screen.getByRole('button', { name: 'Usuń konto' }));
    expect(
      screen.getByText('Wpisany adres nie zgadza się z adresem konta.'),
    ).toBeVisible();
    expect(calls(fetch, '/api/users/me/delete')).toHaveLength(0);

    await user.clear(
      screen.getByLabelText('Aby potwierdzić, wpisz adres e-mail konta'),
    );
    await user.type(
      screen.getByLabelText('Aby potwierdzić, wpisz adres e-mail konta'),
      profile.email,
    );
    await user.type(screen.getByLabelText('Hasło'), 'Haslo-1234');
    await user.click(screen.getByRole('button', { name: 'Usuń konto' }));

    expect(await screen.findByText(/Konto zostało usunięte/)).toBeVisible();
    expect(session.getCurrentUser()).toBeNull();
    const [deleted] = calls(fetch, '/api/users/me/delete');
    expect(JSON.parse(deleted![1].body)).toEqual({
      confirmEmail: profile.email,
      password: 'Haslo-1234',
    });
  });

  it('signs out every device after a confirmation, this one too', async () => {
    const user = userEvent.setup();
    const fetch = await openAt(
      '/profile/account',
      'Konto i bezpieczeństwo',
      profile,
      new Response(null, { status: 204 }),
    );

    await user.click(
      screen.getByRole('link', { name: 'Wyloguj ze wszystkich urządzeń' }),
    );
    // Says what happens: this device too, elsewhere within the access's last minutes.
    expect(
      screen.getByText(/Wylogujemy Cię ze wszystkich urządzeń, także z tego/),
    ).toBeVisible();
    expect(
      screen.getByText(/Na pozostałych może to potrwać do 15 minut/),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Wyloguj ze wszystkich urządzeń' }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Zaloguj się lub załóż konto',
      }),
    ).toBeVisible();
    expect(
      screen.getByText('Wylogowano ze wszystkich urządzeń.'),
    ).toBeVisible();
    const [everywhere] = calls(fetch, '/api/auth/logout-everywhere');
    expect(everywhere![1]).toMatchObject({
      method: 'POST',
      credentials: 'same-origin',
      headers: expect.objectContaining({ Authorization: 'Bearer token-17' }),
    });
    expect(session.getCurrentUser()).toBeNull();
  });
});
