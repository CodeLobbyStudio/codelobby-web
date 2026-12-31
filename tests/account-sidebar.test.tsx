import { act, fireEvent, render, screen } from '@testing-library/react';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountLayout } from '../src/app/layouts/AccountLayout';
import { useAccountSidebarSlot } from '../src/app/layouts/accountSidebarSlot';
import { SiteShell } from '../src/app/layouts/SiteShell';

const onSave = vi.fn();

/** A page's form whose submit button may sit in the sidebar (a page that keeps the side navigation). */
function FormWithSave() {
  const slot = useAccountSidebarSlot();
  const formId = useId();
  const save = (
    <button type="submit" form={formId}>
      Zapisz zmiany
    </button>
  );
  return (
    <>
      <form
        id={formId}
        aria-label="Zadanie"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        {!slot && save}
      </form>
      {slot && createPortal(save, slot)}
    </>
  );
}

function renderAccount(path: string) {
  // Same nesting as the app: the site shell (with its error boundary) around
  // the account layout, so a remount anywhere above the panel is caught.
  const router = createMemoryRouter(
    [
      {
        element: <SiteShell />,
        children: [
          {
            element: <AccountLayout />,
            children: [
              { path: '/lobbies', element: <p>Lista lobby</p> },
              { path: '/lobbies/7', element: <p>Pokój lobby</p> },
              { path: '/profile', element: <p>Dane profilu</p> },
              { path: '/profile/tasks/1', element: <p>Kreator zadania</p> },
              { path: '/dev/tasks', element: <p>Katalog</p> },
              { path: '/dev/workspace', element: <FormWithSave /> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('account sidebar', () => {
  const originalAnimate = HTMLElement.prototype.animate;
  afterEach(() => {
    vi.restoreAllMocks();
    onSave.mockReset();
    HTMLElement.prototype.animate = originalAnimate;
    Reflect.deleteProperty(window, 'matchMedia');
  });

  function screenIsWide(wide: boolean) {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: wide,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
  }

  it('gives the lobby section its own page: title, switch and panel, no side navigation', () => {
    renderAccount('/lobbies');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Moje lobby' }),
    ).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Lobby' });
    expect(
      [...nav.querySelectorAll('a')].map((link) => link.textContent?.trim()),
    ).toEqual(['Moje lobby', 'Utwórz lobby', 'Dołącz kodem']);
    expect(nav.querySelector('a[aria-current="page"]')).toHaveAttribute(
      'href',
      '/lobbies',
    );
    expect(document.querySelector('.account-sidebar')).toBeNull();
    expect(screen.getByText('Lista lobby')).toBeInTheDocument();
  });

  it('gives a task its own page too: the wizard in the profile, no side navigation', () => {
    renderAccount('/profile/tasks/1');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Edytuj zadanie' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Moje zadania' })).toHaveAttribute(
      'href',
      '/profile/tasks',
    );
    expect(document.querySelector('.account-sidebar')).toBeNull();
    expect(screen.getByText('Kreator zadania')).toBeInTheDocument();
  });

  it('lets a lobby draw its own page: no side navigation around it', () => {
    renderAccount('/lobbies/7');

    expect(screen.getByText('Pokój lobby')).toBeInTheDocument();
    expect(document.querySelector('.account-sidebar')).toBeNull();
  });

  it("puts a page's save button under the navigation and it still submits", () => {
    screenIsWide(true);
    renderAccount('/dev/workspace');

    const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
    expect(document.querySelector('.account-sidebar')).toContainElement(save);
    fireEvent.click(save);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('keeps the save button in the form when the sidebar is above the page', () => {
    screenIsWide(false);
    renderAccount('/dev/workspace');

    expect(screen.getByRole('form', { name: 'Zadanie' })).toContainElement(
      screen.getByRole('button', { name: 'Zapisz zmiany' }),
    );
  });

  it('keeps the panel and its rows when moving between pages with the side navigation', async () => {
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate;

    // Only the local previews keep the side navigation (the profile, the lobby section, a task
    // and a lobby itself have pages of their own).
    const router = renderAccount('/dev/tasks');
    const nav = screen.getByRole('navigation', { name: 'Podglądy lokalne' });
    const firstRow = screen.getByRole('link', { name: 'Katalog zadań' });
    const panel = document.querySelector('.account-content');

    await act(() => router.navigate('/dev/workspace'));

    expect(document.querySelector('.account-content')).toBe(panel);
    expect(screen.getByRole('form', { name: 'Zadanie' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Podglądy lokalne' })).toBe(
      nav,
    );
    expect(screen.getByRole('link', { name: 'Katalog zadań' })).toBe(firstRow);
    // The same rows: the panel keeps its height, nothing to resize.
    expect(animate).not.toHaveBeenCalled();
  });
});
