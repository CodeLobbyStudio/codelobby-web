import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

function renderAt(path: string) {
  vi.stubGlobal('fetch', vi.fn());
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('privacy policy and terms', () => {
  it.each([
    ['/polityka-prywatnosci', 'Polityka prywatności', 'Pliki cookies'],
    ['/regulamin', 'Regulamin', 'Oceny i ranking'],
  ])('shows %s with its title', (path, title, section) => {
    renderAt(path);

    expect(
      screen.getByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: new RegExp(section) }),
    ).toBeVisible();
    expect(document.title).toBe(`${title} — CodeLobby`);
  });

  it('links both from the footer', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const footer = within(
      screen.getByRole('navigation', { name: 'Informacje' }),
    );

    await user.click(footer.getByRole('link', { name: 'Regulamin' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Regulamin' }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Informacje' })).getByRole(
        'link',
        { name: 'Kontakt' },
      ),
    ).toHaveAttribute('href', '/kontakt');
  });

  it('glides to the top instead of reloading the page already open', async () => {
    const user = userEvent.setup();
    const scrolled = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderAt('/regulamin');
    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Regulamin',
    });

    await user.click(
      within(screen.getByRole('navigation', { name: 'Informacje' })).getByRole(
        'link',
        { name: 'Regulamin' },
      ),
    );

    // The same page, the same element: nothing was rendered anew.
    expect(screen.getByRole('heading', { level: 1, name: 'Regulamin' })).toBe(
      heading,
    );
    await waitFor(() =>
      expect(scrolled).toHaveBeenCalledWith(
        expect.objectContaining({ top: 0 }),
      ),
    );
    scrolled.mockRestore();
  });

  it('lists its parts on the side and switches between the documents', () => {
    renderAt('/regulamin');

    const contents = within(
      screen.getByRole('navigation', { name: 'Spis treści' }),
    );
    const part = contents.getByRole('link', { name: /Oceny i ranking/ });
    const target = part.getAttribute('href')!.slice(1);
    expect(document.getElementById(target)).toHaveTextContent(
      /Oceny i ranking/,
    );
    const documents = within(
      screen.getByRole('navigation', { name: 'Dokumenty' }),
    );
    expect(documents.getByRole('link', { name: 'Regulamin' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      documents.getByRole('link', { name: 'Polityka prywatności' }),
    ).toHaveAttribute('href', '/polityka-prywatnosci');
  });

  it('marks a part picked in the contents at once and takes the reader there', async () => {
    const user = userEvent.setup();
    renderAt('/regulamin');

    const contents = within(
      screen.getByRole('navigation', { name: 'Spis treści' }),
    );
    expect(
      contents.getByRole('link', { name: /Postanowienia ogólne/ }),
    ).toHaveAttribute('aria-current', 'true');
    const part = contents.getByRole('link', { name: /Oceny i ranking/ });
    await user.click(part);

    // Marked before the page has got there, and the only one marked.
    expect(part).toHaveAttribute('aria-current', 'true');
    expect(
      contents
        .getAllByRole('link')
        .filter((link) => link.hasAttribute('aria-current')),
    ).toHaveLength(1);
    const heading = screen.getByRole('heading', {
      level: 2,
      name: /Oceny i ranking/,
    });
    expect(heading).toHaveFocus();
    expect(window.location.hash).toBe(`#${heading.id}`);
    window.history.replaceState(null, '', window.location.pathname);
  });

  it('marks the part the address names when it changes on the open document', async () => {
    const user = userEvent.setup();
    /** Somewhere on the page, a link to a part of the document already open. */
    function ToComplaints() {
      const navigate = useNavigate();
      return (
        <button
          type="button"
          onClick={() => void navigate('/regulamin#reklamacje')}
        >
          Do reklamacji
        </button>
      );
    }
    vi.stubGlobal('fetch', vi.fn());
    render(
      <MemoryRouter initialEntries={['/regulamin']}>
        <App />
        <ToComplaints />
      </MemoryRouter>,
    );
    const contents = within(
      screen.getByRole('navigation', { name: 'Spis treści' }),
    );

    await user.click(screen.getByRole('button', { name: 'Do reklamacji' }));

    // The part named, not a later one (here every heading is at the top, as near the end).
    await waitFor(() =>
      expect(
        contents.getByRole('link', { name: /Reklamacje/ }),
      ).toHaveAttribute('aria-current', 'true'),
    );
  });

  it('switches documents in place: the switch stays, the title and the text change at once', async () => {
    const user = userEvent.setup();
    renderAt('/regulamin');
    const documents = screen.getByRole('navigation', { name: 'Dokumenty' });
    const thumb = documents.querySelector('.showcase-switch-thumb');

    await user.click(
      within(documents).getByRole('link', { name: 'Polityka prywatności' }),
    );

    // The same switch (its thumb slides, nothing is built anew), the new document right away.
    expect(screen.getByRole('navigation', { name: 'Dokumenty' })).toBe(
      documents,
    );
    expect(documents.querySelector('.showcase-switch-thumb')).toBe(thumb);
    expect(
      within(documents).getByRole('link', { name: 'Polityka prywatności' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      within(documents).getByRole('link', { name: 'Regulamin' }),
    ).not.toHaveAttribute('aria-current');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Polityka prywatności' }),
    ).toBeVisible();
    expect(document.title).toBe('Polityka prywatności — CodeLobby');
    // Its own contents (the other document's are gone).
    const contents = within(
      screen.getByRole('navigation', { name: 'Spis treści' }),
    );
    expect(
      contents.getByRole('link', { name: /Administrator danych/ }),
    ).toBeVisible();
    expect(
      contents.queryByRole('link', { name: /Postanowienia ogólne/ }),
    ).toBeNull();
  });

  it('has a contact page with a line for each matter, each writing to its address', async () => {
    const user = userEvent.setup();
    renderAt('/kontakt');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Napisz do nas' }),
    ).toBeVisible();
    expect(document.title).toBe('Kontakt — CodeLobby');
    const topics = within(
      screen.getByRole('region', { name: 'W jakiej sprawie piszesz?' }),
    );
    expect(
      topics
        .getAllByRole('article')
        .map((line) => within(line).getByRole('heading').textContent),
    ).toEqual([
      'Konto i logowanie',
      'Błąd w aplikacji',
      'Dane osobowe',
      'Zajęcia i rekrutacja',
      'Współpraca i media',
      'Reklamacje i zgłoszenia',
    ]);

    // „Napisz” offers where to write: a new message to the matter's address, with its subject.
    const bug = within(
      topics.getByRole('article', { name: 'Błąd w aplikacji' }),
    );
    const write = bug.getByRole('button', { name: 'Napisz' });
    expect(write).toHaveAttribute('aria-expanded', 'false');
    await user.click(write);
    expect(write).toHaveAttribute('aria-expanded', 'true');
    const gmail = bug.getByRole('link', { name: /Gmail/ });
    expect(gmail).toHaveAttribute('target', '_blank');
    // Gmail's compose view, in whichever account is signed in, not forced full screen.
    expect(gmail).toHaveAttribute(
      'href',
      'https://mail.google.com/mail/?view=cm&to=codelobby.app%40gmail.com&su=CodeLobby%20%E2%80%93%20b%C5%82%C4%85d',
    );
    expect(bug.getByRole('link', { name: /Outlook/ })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(
      bug.getByRole('link', { name: /Aplikacja pocztowa/ }),
    ).toHaveAttribute(
      'href',
      'mailto:codelobby.app@gmail.com?subject=CodeLobby%20%E2%80%93%20b%C5%82%C4%85d',
    );
    await user.keyboard('{Escape}');
    expect(write).toHaveAttribute('aria-expanded', 'false');
    expect(write).toHaveFocus();
    expect(bug.queryByRole('link', { name: /Gmail/ })).toBeNull();

    // From the keyboard: an arrow opens the list onto its first choice, and moves along it.
    await user.keyboard('{ArrowDown}');
    expect(write).toHaveAttribute('aria-expanded', 'true');
    expect(bug.getByRole('link', { name: /Gmail/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(bug.getByRole('link', { name: /Outlook/ })).toHaveFocus();
    await user.keyboard('{End}');
    expect(bug.getByRole('link', { name: /Aplikacja pocztowa/ })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(write).toHaveFocus();

    // A choice closes the list, back onto the button.
    await user.click(write);
    await user.click(bug.getByRole('link', { name: /Aplikacja pocztowa/ }));
    expect(write).toHaveAttribute('aria-expanded', 'false');
    expect(write).toHaveFocus();

    // Low in the window, with no room under the button, the list stands above it.
    const rect = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue(DOMRect.fromRect({ y: 700, height: 44 }));
    const height = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockReturnValue(130);
    await user.click(write);
    expect(bug.getByRole('list')).toHaveAttribute('data-above');
    await user.keyboard('{Escape}');
    rect.mockReturnValue(DOMRect.fromRect({ y: 200, height: 44 }));
    await user.click(write);
    expect(bug.getByRole('list')).not.toHaveAttribute('data-above');
    await user.keyboard('{Escape}');
    rect.mockRestore();
    height.mockRestore();

    // Business matters go to the other address; one list open at a time.
    const media = within(
      topics.getByRole('article', { name: 'Współpraca i media' }),
    );
    const other = media.getByRole('button', { name: 'Napisz' });
    await user.click(write);
    other.focus();
    await user.keyboard('{ArrowDown}');
    expect(other).toHaveAttribute('aria-expanded', 'true');
    expect(write).toHaveAttribute('aria-expanded', 'false');
    expect(
      media.getByRole('link', { name: /Aplikacja pocztowa/ }),
    ).toHaveAttribute(
      'href',
      'mailto:jedreekwork@gmail.com?subject=CodeLobby%20%E2%80%93%20wsp%C3%B3%C5%82praca',
    );
    await user.keyboard('{Escape}');

    // At the panel's foot, for writing from one's own mailbox: both addresses, each with a small
    // button that copies it and says so, and who runs the service.
    const direct = within(
      screen.getByRole('region', { name: 'Wolisz napisać bezpośrednio?' }),
    );
    expect(direct.getByText('codelobby.app@gmail.com')).toBeVisible();
    expect(direct.getByText('jedreekwork@gmail.com')).toBeVisible();
    expect(direct.getByText(/Jędrzej Stefanowski/)).toBeVisible();
    await user.click(
      direct.getAllByRole('button', { name: 'Skopiuj adres' })[0]!,
    );
    expect(direct.getAllByRole('status')[0]).toHaveTextContent(
      'Adres skopiowany.',
    );
    await expect(navigator.clipboard.readText()).resolves.toBe(
      'codelobby.app@gmail.com',
    );
  });

  it.each([
    ['/register', '^Zakładając konto', 'Polityką prywatności'],
    ['/login', '^Zakładając konto', 'Polityką prywatności'],
  ])(
    'says on %s, at the foot, that going on accepts the terms and the privacy policy was read',
    (path, lead, privacy) => {
      renderAt(path);

      const note = screen.getByText(new RegExp(lead));
      // One wording everywhere: the terms accepted, the privacy policy read (not accepted).
      expect(note).toHaveTextContent(
        /akceptujesz Regulamin i\s+potwierdzasz zapoznanie się z\s+Polityką prywatności\./i,
      );
      expect(
        within(note).getByRole('link', { name: 'Regulamin' }),
      ).toHaveAttribute('href', '/regulamin');
      expect(within(note).getByRole('link', { name: privacy })).toHaveAttribute(
        'href',
        '/polityka-prywatnosci',
      );
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    },
  );
});
