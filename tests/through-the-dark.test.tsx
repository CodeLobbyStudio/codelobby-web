import { useLayoutEffect } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { afterDark, aheadMs, goDark, goLight } from '../src/app/dark';
import { foldLifted } from '../src/app/liftedPanel';
import {
  leadsToSignIn,
  noteRenderedLocation,
  useTransitionNavigate,
} from '../src/app/pageTransition';
import { session } from '../src/features/auth/session';

const dark = () => document.querySelector('.page-dark');

beforeEach(() => {
  // jsdom moves nothing: a layer is where it is going at once.
  Element.prototype.animate = vi.fn(
    () =>
      ({ finished: Promise.resolve(), cancel() {} }) as unknown as Animation,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (Element.prototype as Partial<Element>).animate;
  window.history.replaceState(null, '', '/');
});

it('begins what waits only with the light, and leaves nothing behind', async () => {
  const early = vi.fn();
  afterDark(early);
  expect(early).toHaveBeenCalledWith(0);

  const begin = vi.fn();
  const never = vi.fn();
  await goDark(false);
  expect(dark()).toBeInTheDocument();
  afterDark(begin);
  afterDark(never)();
  expect(begin).not.toHaveBeenCalled();

  await goLight(true);
  expect(begin).toHaveBeenCalledExactlyOnceWith(aheadMs);
  expect(never).not.toHaveBeenCalled();
  expect(dark()).toBeNull();
});

it('goes on in the same dark when another change is asked for meanwhile', async () => {
  const first = goDark(true);
  expect(dark()).toHaveAttribute('data-under');
  const second = goDark(false);
  expect(await first).toBe(false);
  expect(await second).toBe(true);
  expect(document.querySelectorAll('.page-dark')).toHaveLength(1);
  expect(dark()).not.toHaveAttribute('data-under');
  await goLight(false);
});

function Page({ name }: { name: string }) {
  const { key, pathname } = useLocation();
  useLayoutEffect(() => noteRenderedLocation(key, pathname), [key, pathname]);
  const navigate = useTransitionNavigate();
  return (
    <main>
      <h1>{name}</h1>
      <button type="button" onClick={() => navigate('/')}>
        Dom
      </button>
      <button type="button" onClick={() => navigate('/kontakt')}>
        Kontakt
      </button>
      {/* As the header's links do. */}
      <button
        type="button"
        onClick={() => navigate('/profile', {}, 'page-transition-dissolve')}
      >
        Profil
      </button>
      <button
        type="button"
        onClick={() =>
          navigate('/profile/account/email', {}, 'page-transition-fade')
        }
      >
        Zmień e-mail
      </button>
      <button
        type="button"
        onClick={() => navigate('/lobbies', {}, 'page-transition-dissolve')}
      >
        Lobby
      </button>
      <button
        type="button"
        onClick={() => window.history.replaceState({ key: 'inny' }, '')}
      >
        Inna droga
      </button>
    </main>
  );
}

const site = () =>
  render(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Page name="Główna" />} />
        <Route path="/kontakt" element={<Page name="Kontakt" />} />
        <Route path="/profile" element={<Page name="Profil" />} />
        <Route path="/lobbies" element={<Page name="Lobby" />} />
        <Route
          path="/profile/account/email"
          element={<Page name="Nowy adres" />}
        />
      </Routes>
    </BrowserRouter>,
  );

it('builds the home page in the dark and brings it out', async () => {
  window.history.replaceState(null, '', '/kontakt');
  site();
  fireEvent.click(screen.getByRole('button', { name: 'Dom' }));
  // At once, before anything else is done.
  expect(dark()).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('page-transition');
  expect(screen.getByRole('heading')).toHaveTextContent('Kontakt');
  await waitFor(() =>
    expect(screen.getByRole('heading')).toHaveTextContent('Główna'),
  );
  await waitFor(() => expect(dark()).toBeNull());
  await waitFor(() =>
    expect(document.documentElement).not.toHaveClass('page-transition'),
  );
});

it('leaves the home page the same way, at once and for good', async () => {
  window.history.replaceState(null, '', '/');
  site();
  fireEvent.click(screen.getByRole('button', { name: 'Kontakt' }));
  expect(dark()).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getByRole('heading')).toHaveTextContent('Kontakt'),
  );
  await waitFor(() => expect(dark()).toBeNull());
  await waitFor(() =>
    expect(document.documentElement.className).not.toContain('page-transition'),
  );
});

it('comes to the profile and leaves it under the header that stands', async () => {
  vi.spyOn(session, 'getSnapshot').mockReturnValue({
    status: 'authenticated',
  } as never);
  window.history.replaceState(null, '', '/lobbies');
  site();
  for (const name of ['Profil', 'Lobby']) {
    fireEvent.click(screen.getByRole('button', { name }));
    expect(dark()).toHaveAttribute('data-under');
    await waitFor(() =>
      expect(screen.getByRole('heading')).toHaveTextContent(name),
    );
    await waitFor(() => expect(dark()).toBeNull());
  }
});

it('takes the header along where a guest will be asked to sign in, by any link', async () => {
  window.history.replaceState(null, '', '/kontakt');
  site();
  expect(leadsToSignIn('/lobbies/join')).toBe(true);
  expect(leadsToSignIn('/regulamin')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Lobby' }));
  expect(dark()).toBeInTheDocument();
  expect(dark()).not.toHaveAttribute('data-under');
  await waitFor(() => expect(dark()).toBeNull());
});

it('holds the panel left until it is told to fold, with no password in its likeness', () => {
  Element.prototype.getAnimations = () => [];
  const screenLeft = document.createElement('div');
  screenLeft.className = 'account-sheet';
  screenLeft.innerHTML =
    '<div class="auth-panel"><input type="password" /></div>';
  document.body.append(screenLeft);
  screenLeft.querySelector('input')!.value = 'tajne-haslo';
  vi.mocked(Element.prototype.animate).mockClear();

  const fold = foldLifted(true)!;
  const field = document.querySelector<HTMLInputElement>('.page-lifted input')!;
  expect(field.value).toBe('xxxxxxxxxxx');
  expect(Element.prototype.animate).not.toHaveBeenCalled();
  fold();
  fold();
  // Its height and its fading, once each.
  expect(Element.prototype.animate).toHaveBeenCalledTimes(2);
  document.querySelector('.page-lifted')!.remove();
  screenLeft.remove();
});

it('opens an account screen in the dark, the header going with the page', async () => {
  window.history.replaceState(null, '', '/profile');
  site();
  fireEvent.click(screen.getByRole('button', { name: 'Zmień e-mail' }));
  expect(dark()).toBeInTheDocument();
  expect(dark()).not.toHaveAttribute('data-under');
  await waitFor(() =>
    expect(screen.getByRole('heading')).toHaveTextContent('Nowy adres'),
  );
  await waitFor(() => expect(dark()).toBeNull());
});

it('folds up a likeness of the panel left, with what was typed, and takes it away', async () => {
  Element.prototype.getAnimations = () => [];
  const screenLeft = document.createElement('div');
  screenLeft.className = 'account-sheet';
  screenLeft.innerHTML =
    '<div class="auth-panel"><h1 id="tytul">Zmień hasło</h1><input name="haslo" data-first-field="" /></div>';
  document.body.append(screenLeft);
  const panel = screenLeft.querySelector<HTMLElement>('.auth-panel')!;
  panel.querySelector('input')!.value = 'wpisane';

  foldLifted();
  const lifted = document.querySelector<HTMLElement>('.page-lifted')!;
  expect(lifted).toHaveAttribute('inert');
  expect(lifted.querySelector('[data-first-field]')).toBeNull();
  // Found by the same styles, but nobody's second „Zmień hasło” to a script or a reader.
  expect(lifted.querySelector('.account-sheet .auth-panel')).not.toBeNull();
  expect(lifted.querySelector('[id], [name]')).toBeNull();
  expect(lifted.querySelector('input')).toHaveValue('wpisane');
  expect(panel.style.visibility).toBe('hidden');
  await waitFor(() =>
    expect(document.querySelector('.page-lifted')).toBeNull(),
  );

  screenLeft.remove();
  // Nothing to fold where there is no such panel.
  foldLifted();
  expect(document.querySelector('.page-lifted')).toBeNull();
  delete (Element.prototype as Partial<Element>).getAnimations;
});

it('lets another way taken meanwhile count', async () => {
  window.history.replaceState(null, '', '/kontakt');
  site();
  fireEvent.click(screen.getByRole('button', { name: 'Dom' }));
  fireEvent.click(screen.getByRole('button', { name: 'Inna droga' }));
  await waitFor(() => expect(dark()).toBeNull());
  await act(async () => undefined);
  expect(screen.getByRole('heading')).toHaveTextContent('Kontakt');
});
