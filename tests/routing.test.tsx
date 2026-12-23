import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { StrictMode } from 'react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { tabTitle } from '../src/app/tabTitles';
import { App } from '../src/app/App';
import TeamPage from '../src/app/pages/team/TeamPage';
import { nightfall } from '../src/app/layouts/headerGround';

function renderRoute(path: string | { pathname: string; state: unknown }) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

function GoBack() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => void navigate(-1)}>
      Wstecz w przeglądarce
    </button>
  );
}

describe('application routing', () => {
  it.each([
    ['/kontakt/', 'Kontakt'],
    ['/Regulamin', 'Regulamin'],
    ['/login/', 'Logowanie'],
  ])('knows %s for the page it is', async (address, title) => {
    renderRoute(address);
    await waitFor(() => expect(document.title).toBe(`${title} — CodeLobby`));
  });

  it('ignores saved section navigation on reload but still handles the next click', async () => {
    render(
      <StrictMode>
        <MemoryRouter
          initialEntries={[
            {
              pathname: '/',
              key: 'saved-entry',
              state: {
                section: 'jak-to-dziala',
                navigationItem: 'Jak to działa',
              },
            },
          ]}
        >
          <App />
        </MemoryRouter>
      </StrictMode>,
    );
    const lobby = screen.getByRole('link', { name: 'Jak to działa' });
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 0,
      behavior: 'instant',
    });
    expect(window.history.scrollRestoration).toBe('manual');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(lobby).not.toHaveAttribute('aria-current');
    expect(document.getElementById('jak-to-dziala')).not.toHaveFocus();
    await userEvent.setup().click(lobby);
    expect(document.getElementById('jak-to-dziala')).toHaveFocus();
    expect(lobby).toHaveAttribute('aria-current', 'location');
  });

  it('does not light a section picked long ago when Back brings the page to where it was left', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
        <GoBack />
      </MemoryRouter>,
    );
    const nav = () =>
      within(screen.getByRole('navigation', { name: 'Nawigacja główna' }));
    await user.click(nav().getByRole('link', { name: 'Edytor' }));
    expect(nav().getByRole('link', { name: 'Edytor' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await user.click(screen.getByRole('link', { name: 'Regulamin' }));
    await waitFor(() => expect(document.title).toMatch(/^Regulamin/));
    await user.click(
      screen.getByRole('button', { name: 'Wstecz w przeglądarce' }),
    );
    await waitFor(() => expect(document.title).not.toMatch(/^Regulamin/));
    expect(nav().getByRole('link', { name: 'Edytor' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('lights the link of the section in view while the page scrolls', async () => {
    // The sections' tops on the page (JSDOM lays nothing out); the screen is 768 px tall.
    const tops: Record<string, number> = {
      'jak-to-dziala': 1200,
      edytor: 1900,
      ranking: 2500,
      // Without a link of its own: there, none is lit.
      'dwa-dni': 3100,
    };
    let scrolled = 0;
    const rect = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        const top = (tops[this.id] ?? 0) - scrolled;
        return DOMRect.fromRect({ y: top, height: 500 });
      });
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      value: 4000,
    });
    const scrollTo = async (y: number) => {
      scrolled = y;
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        value: y,
      });
      await act(async () => {
        window.dispatchEvent(new Event('scroll'));
        await new Promise((done) => requestAnimationFrame(done));
      });
    };
    try {
      const user = userEvent.setup();
      renderRoute('/');
      const nav = within(
        screen.getByRole('navigation', { name: 'Nawigacja główna' }),
      );
      const lit = () =>
        nav
          .getAllByRole('link')
          .filter((link) => link.getAttribute('aria-current') === 'location')
          .map((link) => link.textContent);
      // The end of the page comes after its first picture.
      await waitFor(() =>
        expect(document.getElementById('dwa-dni')).toBeInTheDocument(),
      );
      await scrollTo(0);
      expect(lit()).toEqual([]);
      // Nor on a tall screen, where the films start above its middle.
      tops['jak-to-dziala'] = 300;
      await scrollTo(1);
      expect(lit()).toEqual([]);
      tops['jak-to-dziala'] = 1200;
      // By hand: the section whose top has passed the middle of the screen.
      await scrollTo(1500);
      expect(lit()).toEqual(['Jak to działa']);
      await scrollTo(1600);
      expect(lit()).toEqual(['Edytor']);
      await scrollTo(3000);
      expect(lit()).toEqual([]);
      // Picked in the header: lit at once, and on the way there (past "Jak to działa").
      await scrollTo(0);
      await user.click(nav.getByRole('link', { name: 'Ranking' }));
      expect(lit()).toEqual(['Ranking']);
      await scrollTo(1500);
      expect(lit()).toEqual(['Ranking']);
      await scrollTo(2300);
      expect(lit()).toEqual(['Ranking']);
      // There: the link follows the page again.
      await scrollTo(1500);
      expect(lit()).toEqual(['Jak to działa']);
    } finally {
      rect.mockRestore();
      Reflect.deleteProperty(document.documentElement, 'scrollHeight');
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        value: 0,
      });
    }
  });

  it('lists the header links in their order, with the pages still being made while developing', () => {
    renderRoute('/');
    expect(
      screen.queryByRole('button', { name: 'Menu' }),
    ).not.toBeInTheDocument();
    const links = within(
      screen.getByRole('navigation', { name: 'Nawigacja główna' }),
    ).getAllByRole('link');
    expect(
      links.map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Lobby', '/lobbies'],
      ['Jak to działa', '/'],
      ['Edytor', '/'],
      ['Ranking', '/'],
      ['Dla prowadzących', '/dla-prowadzacych'],
    ]);
  });

  it('opens the guide for lecturers, lights its link and goes on to the other guide', async () => {
    const user = userEvent.setup();
    renderRoute('/');
    const nav = within(
      screen.getByRole('navigation', { name: 'Nawigacja główna' }),
    );
    await user.click(nav.getByRole('link', { name: 'Dla prowadzących' }));
    expect(
      await screen.findByRole('heading', {
        name: 'Dla prowadzących',
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(nav.getByRole('link', { name: 'Dla prowadzących' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(document.title).toBe(tabTitle('/dla-prowadzacych', ''));
    await user.click(
      within(screen.getByRole('navigation', { name: 'Przewodnik' })).getByRole(
        'link',
        { name: 'Jak mierzymy szybkość' },
      ),
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Jak mierzymy szybkość',
        level: 1,
      }),
    ).toBeInTheDocument();
    // Every round as it was measured, and the middle one.
    expect(screen.getAllByRole('table')).toHaveLength(2);
  });

  it('shows the people of the team page (taken out of the site for now)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <TeamPage />
      </MemoryRouter>,
    );
    const team = within(
      await screen.findByRole('region', { name: 'Nasz zespół' }),
    );
    expect(
      team
        .getAllByRole('article')
        .map((card) => card.getAttribute('aria-label')),
    ).toEqual([
      'Jędrzej Stefanowski',
      'Piotr Korpus',
      'Danylo Rohoza',
      'Karol Matyszczak',
      'Szymon Wojtasik',
    ]);
    // Each person's button leads to their own LinkedIn.
    expect(
      team
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [
        'Połącz się z Jędrzejem',
        'https://www.linkedin.com/in/jedrzej-stefanowski/',
      ],
      [
        'Połącz się z Piotrem',
        'https://www.linkedin.com/in/piotr-korpus-60a718457/',
      ],
      ['Połącz się z Danylem', 'https://www.linkedin.com/in/danylo-rohoza/'],
      [
        'Połącz się z Karolem',
        'https://www.linkedin.com/in/karol-matyszczak-231810457/',
      ],
      ['Połącz się z Szymonem', 'https://www.linkedin.com/in/szymon-wojtasik/'],
    ]);
    // A card opens (its arrow on a touch screen) to tell more about the person.
    const card = within(team.getByRole('article', { name: 'Piotr Korpus' }));
    const toggle = card.getByRole('button', { name: 'Opis: Piotr Korpus' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      document.getElementById(toggle.getAttribute('aria-controls')!),
    ).toHaveTextContent(/Zbudował runner/);
  });

  it('lays the header on the mist at the top of the home page, a bar of its own once it moves', () => {
    const scrollTo = (top: number) => {
      Object.defineProperty(window, 'scrollY', {
        value: top,
        configurable: true,
      });
      fireEvent.scroll(window);
    };
    const { container, unmount } = renderRoute('/');
    const header = screen.getByRole('banner');
    const dusk = container.querySelector('.home-dusk')!;
    const duskAt = (top: number) =>
      vi
        .spyOn(dusk, 'getBoundingClientRect')
        .mockReturnValue({ top, height: 500 } as DOMRect);
    try {
      expect(header).toHaveAttribute('data-over', 'mist');
      duskAt(700);
      scrollTo(1);
      expect(header).toHaveAttribute('data-over', 'light');
      // Its ground comes with the scroll, not at once.
      const ground = header.querySelector<HTMLElement>('.header-ground')!;
      expect(Number(ground.style.opacity)).toBeLessThan(0.1);
      scrollTo(400);
      expect(ground.style.opacity).toBe('1');
      // Over the dark part it is as on every other page.
      duskAt(-300);
      scrollTo(1000);
      expect(header).toHaveAttribute('data-over', 'dark');
      scrollTo(0);
      expect(header).toHaveAttribute('data-over', 'mist');
    } finally {
      scrollTo(0);
      unmount();
    }
    renderRoute('/kontakt');
    expect(screen.getByRole('banner')).not.toHaveAttribute('data-over');
  });

  it('darkens the header with the page, and never leaves it half way', () => {
    const fall = nightfall(0);
    expect([0, 0.03, 0.25, 0.5].map(fall.move)).toEqual([0, 0, 0.25, 0.5]);
    expect(fall.settle()).toBe(1);
    // Scrolled on, it does not go back to a grey it has left.
    expect(fall.move(0.7)).toBe(1);
    expect(fall.move(1)).toBe(1);
    // A hand not quite steady does not turn it.
    expect(fall.move(0.95)).toBe(1);
    // On the way up it lightens evenly, from where it turned.
    expect(fall.move(0.8)).toBeCloseTo(0.8);
    expect(fall.move(0.4)).toBeCloseTo(0.4);
    expect(fall.settle()).toBe(0);
    expect(fall.move(0)).toBe(0);
    // A page come back to where it was left has its look at once.
    expect(nightfall(0.8).settle()).toBe(1);
    expect(nightfall(0.2).settle()).toBe(0);
  });

  it.each([
    ['down', 1],
    ['up', -1],
  ])(
    'never turns the header back while the page goes %s, however it pauses',
    (_, way) => {
      for (const step of [0.01, 0.03, 0.08, 0.21, 0.4]) {
        const fall = nightfall(way > 0 ? 0 : 1);
        let before = way > 0 ? 0 : 1;
        for (let gone = step; gone < 1.4; gone += step) {
          const to = Math.min(1, Math.max(0, way > 0 ? gone : 1 - gone));
          for (const night of [fall.move(to), fall.settle()]) {
            expect((night - before) * way).toBeGreaterThanOrEqual(0);
            before = night;
          }
        }
        expect(before).toBe(way > 0 ? 1 : 0);
      }
    },
  );

  it.each([true, false])(
    'has no way to the team page (developing: %s)',
    (dev) => {
      vi.stubEnv('DEV', dev);
      try {
        renderRoute('/zespol');
        const nav = within(
          screen.getByRole('navigation', { name: 'Nawigacja główna' }),
        );
        expect(
          nav.getAllByRole('link').map((link) => link.textContent),
        ).toEqual([
          'Lobby',
          'Jak to działa',
          'Edytor',
          'Ranking',
          'Dla prowadzących',
        ]);
        expect(
          screen.getByRole('heading', { name: 'Nie znaleziono strony' }),
        ).toBeInTheDocument();
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it('scrolls from login to landing sections without fragment links', async () => {
    const user = userEvent.setup();
    renderRoute('/login');
    await user.click(
      screen.getByRole('link', { name: 'Wróć na stronę główną' }),
    );
    for (const [name, section] of [
      ['Jak to działa', 'jak-to-dziala'],
      ['Edytor', 'edytor'],
      ['Ranking', 'ranking'],
    ]) {
      const link = within(
        screen.getByRole('navigation', { name: 'Nawigacja główna' }),
      ).getByRole('link', { name });
      expect(link).toHaveAttribute('href', '/');
      await user.click(link);
      expect(document.getElementById(section)).toHaveFocus();
      expect(link).toHaveAttribute('aria-current', 'location');
    }
  });

  it('lets visitors leave the account placeholder directly', async () => {
    const user = userEvent.setup();
    renderRoute('/login');
    await user.click(
      screen.getByRole('link', { name: 'Wróć na stronę główną' }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeInTheDocument();
  });

  it('opens the team landing page and navigates to account entry pages', async () => {
    const user = userEvent.setup();
    renderRoute('/');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /^Kodujcie razem w\sJavie\. Rywalizujcie na\sżywo\.$/,
      }),
    ).toBeInTheDocument();
    // One screen for both.
    for (const [label, title] of [
      ['Zaloguj się', 'Logowanie'],
      ['Załóż konto', 'Rejestracja'],
    ]) {
      const header = within(screen.getByRole('banner'));
      await user.click(header.getByRole('link', { name: label }));
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Zaloguj się lub załóż konto',
        }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('banner')).not.toBeInTheDocument();
      // Only a quiet way home stands there, without the brand.
      expect(
        screen.queryByRole('link', { name: /CodeLobby/ }),
      ).not.toBeInTheDocument();
      expect(document.title).toBe(`${title} — CodeLobby`);
      expect(screen.getByRole('main')).toHaveFocus();
      await user.click(
        screen.getByRole('link', { name: 'Wróć na stronę główną' }),
      );
    }
  });

  it('exposes the real lobby route alongside landing section links', () => {
    renderRoute('/tasks');
    expect(
      screen.getByRole('heading', { name: 'Nie znaleziono strony' }),
    ).toBeInTheDocument();
    const nav = within(
      screen.getByRole('navigation', { name: 'Nawigacja główna' }),
    );
    expect(nav.getByRole('link', { name: 'Edytor' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(nav.getByRole('link', { name: 'Lobby' })).toHaveAttribute(
      'href',
      '/lobbies',
    );
  });

  it('does not request API data while navigating through presentation-only pages', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    try {
      const user = userEvent.setup();
      renderRoute('/');
      for (const name of ['Zaloguj się', 'Załóż konto']) {
        await user.click(
          within(screen.getByRole('banner')).getByRole('link', { name }),
        );
        await user.click(
          screen.getByRole('link', { name: 'Wróć na stronę główną' }),
        );
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('redirects an anonymous visitor from the profile to login', () => {
    renderRoute('/profile');
    expect(
      screen.getByRole('heading', { name: 'Zaloguj się lub załóż konto' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Profil' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the white panel between the sign-in screens, and unfolds it only on the way in', async () => {
    renderRoute('/login');
    const panel = () => document.querySelector('.auth-panel')!;
    expect(panel().closest('.account-sheet')).not.toBeNull();
    expect(panel()).not.toHaveClass('auth-panel--settled');
    // This server does not say whether the address has an account: on to the password.
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ code: 'NOT_FOUND' }), { status: 404 }),
        ),
    );
    await userEvent.type(screen.getByLabelText('E-mail'), 'ada@poczta.pl');
    await userEvent.click(screen.getByRole('button', { name: 'Kontynuuj' }));
    expect(await screen.findByLabelText('Hasło')).toBeVisible();
    expect(panel()).toHaveClass('auth-panel--settled');
    vi.unstubAllGlobals();

    await userEvent.click(
      screen.getByRole('link', { name: 'Wróć na stronę główną' }),
    );
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      /Kodujcie/,
    );
    // Come to again from there, it unfolds again.
    await userEvent.click(screen.getByRole('link', { name: 'Zaloguj się' }));
    await screen.findByRole('heading', { name: 'Zaloguj się lub załóż konto' });
    expect(panel()).not.toHaveClass('auth-panel--settled');
  });

  it('goes to a new password and back, keeping only the address', async () => {
    const user = userEvent.setup();
    renderRoute({
      pathname: '/login/password',
      state: { email: 'ada@poczta.pl' },
    });
    await user.type(screen.getByLabelText('Hasło'), 'tajne-haslo');
    await user.click(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Nie pamiętasz hasła?' }),
    ).toBeInTheDocument();
    const address = screen.getByLabelText('E-mail');
    expect(address).toHaveValue('ada@poczta.pl');

    // The same address: back to its password.
    await user.click(screen.getByRole('link', { name: 'Wróć do logowania' }));
    expect(
      screen.getByRole('heading', { name: 'Podaj hasło' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@poczta.pl');
    expect(screen.getByLabelText('Hasło')).toHaveValue('');

    // Another one: what comes after it is not known yet, so from the start.
    await user.click(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    );
    await user.clear(screen.getByLabelText('E-mail'));
    await user.type(screen.getByLabelText('E-mail'), 'ola@poczta.pl');
    await user.click(screen.getByRole('link', { name: 'Wróć do logowania' }));
    expect(
      screen.getByRole('heading', { name: 'Zaloguj się lub załóż konto' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveValue('ola@poczta.pl');
  });

  it.each(['/login', '/register', '/login/email', '/register/email'])(
    'opens the one sign-in screen at %s, without the header',
    (path) => {
      renderRoute(path);
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Zaloguj się lub załóż konto',
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('textbox', { name: 'E-mail' }),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText('Hasło')).not.toBeInTheDocument();
      // No provider is configured in this build: only the e-mail, and nothing to choose between.
      expect(screen.queryByText('lub')).not.toBeInTheDocument();
      expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    },
  );

  it.each(['/login/password', '/register/password', '/login/code'])(
    'starts from the address when %s is opened without one',
    (path) => {
      renderRoute(path);
      expect(
        screen.getByRole('heading', { name: 'Zaloguj się lub załóż konto' }),
      ).toBeInTheDocument();
    },
  );

  it('shows 404 for unknown URLs and lets the user return home', async () => {
    const user = userEvent.setup();
    renderRoute('/nie-ma-takiej-strony');
    expect(
      screen.getByRole('heading', { name: 'Nie znaleziono strony' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Strona główna' }));
    expect(
      screen.getByRole('heading', { level: 1, name: /Koduj/ }),
    ).toBeInTheDocument();
  });

  it.each([
    ['Utwórz lobby', '/lobbies/new'],
    ['Dołącz kodem', '/lobbies/join'],
  ])(
    'opens %s from the homepage and requests login for visitors',
    async (label, path) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      try {
        const user = userEvent.setup();
        renderRoute('/');
        // At the top of the page and, after its first picture, once more at its end (the footer's own
        // link aside).
        const links = () =>
          within(screen.getByRole('main')).getAllByRole('link', {
            name: label,
          });
        await waitFor(() =>
          expect(links().map((link) => link.getAttribute('href'))).toEqual([
            path,
            path,
          ]),
        );
        await user.click(links()[0]!);
        expect(
          await screen.findByRole('heading', {
            name: 'Zaloguj się lub załóż konto',
          }),
        ).toBeVisible();
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        fetchSpy.mockRestore();
      }
    },
  );

  it('leaves unavailable destinations out of the footer', () => {
    renderRoute('/');
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).queryByRole('button')).not.toBeInTheDocument();
    expect(
      within(footer).queryByRole('link', { name: /GitHub/ }),
    ).not.toBeInTheDocument();
  });
});
