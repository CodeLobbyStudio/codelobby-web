import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { LOGOUT_PATH, logoutOver } from '../features/auth/logoutScreen';
import { noteRenderedLocation } from './pageTransition';
import { isProfileCategory } from './pages/profile/paths';
import { isLobbyCategory } from '../features/lobby/lobbyPaths';
import {
  scrollToSection,
  scrollToTop,
  sectionScrollTop,
  stopGlide,
} from './scrollToSection';
import { homeSections } from './homeSections';
import { landingSection } from './landingSection';
import { keptPlace, notePlace } from './keptPlace';
import { tabTitle } from './tabTitles';
import { plannedPages } from './sitePages';
import { guides, isGuide } from './pages/guide/guides';
import { unfoldFollowsScroll } from './unfoldFollowsScroll';
import { followWheel } from './wheel';

const documents = /^\/(?:regulamin|polityka-prywatnosci)\/?$/;

/**
 * Whether a page was picked in its switch, and so stays where the page was scrolled. The entry of
 * the history keeps that it was: gone back to, a document stands where it was left instead. The
 * lobby section's pages are picked by the browser's back and forward too.
 */
function pickedInSwitch(pathname: string, state: unknown, byHistory: boolean) {
  const picked =
    (state as { fromSwitch?: boolean } | null)?.fromSwitch === true;
  return byHistory
    ? isLobbyCategory(pathname) ||
        (picked && !documents.test(pathname) && !isGuide(pathname))
    : picked;
}

/** Pages under one switch: moving between them with it keeps the page where it was scrolled. */
function sameSwitch(from: string, to: string) {
  const solution = /^\/lobbies\/\d+\/submissions(?=\/\d+$)/;
  return (
    (isProfileCategory(from) && isProfileCategory(to)) ||
    (isLobbyCategory(from) && isLobbyCategory(to)) ||
    (documents.test(from) && documents.test(to)) ||
    (isGuide(from) && isGuide(to)) ||
    // The host stepping through the solutions of one lobby.
    (solution.test(from) && solution.exec(from)?.[0] === solution.exec(to)?.[0])
  );
}

const titles: Record<string, string> = {
  '/': 'Strona główna',
  '/login': 'Logowanie',
  '/login/email': 'Logowanie',
  '/login/password': 'Podaj hasło',
  '/login/code': 'Kod z e-maila',
  '/register': 'Rejestracja',
  '/register/email': 'Rejestracja',
  '/register/password': 'Utwórz hasło',
  '/login/google': 'Logowanie przez Google',
  '/login/github': 'Logowanie przez GitHub',
  '/login/microsoft': 'Logowanie przez Microsoft',
  '/verify-email': 'Potwierdzanie adresu e-mail',
  '/reset-password': 'Resetowanie hasła',
  '/polityka-prywatnosci': 'Polityka prywatności',
  '/regulamin': 'Regulamin',
  '/kontakt': 'Kontakt',
  ...Object.fromEntries(guides.map(({ path, title }) => [path, title])),
  [LOGOUT_PATH]: 'Wylogowanie',
  '/profile': 'Informacje osobiste',
  '/profile/account': 'Konto i bezpieczeństwo',
  '/profile/privacy': 'Dane i prywatność',
  '/profile/account/email': 'Zmiana adresu e-mail',
  '/profile/account/password': 'Zmiana hasła',
  '/profile/account/sessions': 'Wylogowanie ze wszystkich urządzeń',
  '/profile/privacy/delete': 'Usuwanie konta',
  '/profile/tasks': 'Moje zadania',
  '/profile/tasks/new': 'Nowe zadanie',
  '/lobbies': 'Moje lobby',
  '/lobbies/new': 'Utwórz lobby',
  '/lobbies/join': 'Dołącz do lobby',
  ...(import.meta.env.DEV
    ? {
        '/dev/tasks': 'Podgląd katalogu zadań',
        '/dev/workspace': 'Podgląd edytora Java',
        ...Object.fromEntries(
          plannedPages.map(({ label, path }) => [path, label]),
        ),
      }
    : {}),
};

export function RouteEffects() {
  const location = useLocation();
  const { pathname, state, key } = location;
  const byHistory = useNavigationType() === 'POP';
  const initialKey = useRef(key);
  const previousPath = useRef(pathname);
  // A panel that unfolds on entering a page reaches further when the page is scrolled meanwhile.
  useEffect(() => unfoldFollowsScroll(), []);
  useEffect(() => followWheel(), []);
  // Before anything below puts the new page in its place: no glide of the page left moves it.
  useLayoutEffect(() => stopGlide(), [key]);
  // A page transition waits for this before it takes the new page's picture.
  useLayoutEffect(() => noteRenderedLocation(key, pathname), [key, pathname]);
  // Where each page stands, for the browser's back. Noted as it is scrolled: once a page is left,
  // the next one has already been put in its place.
  const shown = useRef(key);
  useLayoutEffect(() => {
    shown.current = key;
  }, [key]);
  useEffect(() => {
    const note = () => notePlace(shown.current, window.scrollY);
    window.addEventListener('scroll', note, { passive: true });
    return () => window.removeEventListener('scroll', note);
  }, []);
  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main')?.focus({ preventScroll: true });
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);
  // Back from "Wylogować się?" ("Anuluj", or the browser's back) to the page it covered: that page
  // was kept, so it comes back as it was left, scrolled as it was, with the focus on "Wyloguj się"
  // again (before its first paint; the usual way into a page is skipped below).
  const covered = useRef<{
    key: string;
    scrollY: number;
    title?: string;
  } | null>(null);
  const returned = useRef<string | null>(null);
  /** The title of the tab as the covered page had it (a lobby's name): the page does not set it anew. */
  const titleLeft = useRef<string>(undefined);
  useLayoutEffect(() => {
    const over = logoutOver(location);
    const page = covered.current;
    covered.current = over
      ? {
          key: over.background.key,
          scrollY: over.scrollY,
          // Before the screen sets its own. The site opened on that screen: the page has had none.
          title:
            page?.title ??
            (key === initialKey.current ? undefined : document.title),
        }
      : null;
    if (over || page?.key !== key) return;
    returned.current = key;
    titleLeft.current = page.title;
    window.scrollTo({ top: page.scrollY, behavior: 'instant' });
    document
      .querySelector<HTMLElement>('[data-logout-trigger]')
      ?.focus({ preventScroll: true });
    // The footer is the one part made anew (that screen has none): it is back with the page too.
    for (const entrance of document
      .querySelector('.site-footer')
      ?.getAnimations?.() ?? [])
      entrance.finish();
  }, [location, key]);
  useLayoutEffect(() => {
    // Coming from another page, the landing page appears where the previous
    // section rests before its first paint, so the glide below is exactly the
    // one a visitor sees moving between those sections on the landing page.
    // The first section has no previous one; starting at the top would race
    // past the hero while it still fades in, so it starts half a screen above.
    const homeNavigation = pathname === '/' && key !== initialKey.current;
    // Gone back to, it stands where it was left, whichever section once led to it.
    if (
      !homeNavigation ||
      byHistory ||
      previousPath.current === pathname ||
      returned.current === key
    )
      return;
    const landing = landingSection(state?.section);
    if (!landing) return;
    const previous = landingSection(
      homeSections[homeSections.findIndex(({ id }) => id === state.section) - 1]
        ?.id,
    );
    window.scrollTo({
      top: previous
        ? sectionScrollTop(previous.target, previous.centered)
        : Math.max(
            0,
            sectionScrollTop(landing.target, landing.centered) -
              window.innerHeight / 2,
          ),
      behavior: 'instant',
    });
  }, [pathname, state, key, byHistory]);
  /** The page change (its key) that has put the page at its top (or back where it was left). */
  const atTop = useRef<string | null>(null);
  // Before the first paint: the new page must not be seen, not even for a frame, where the one left
  // was scrolled. And once only: whoever scrolls the new page at once is not brought back up.
  useLayoutEffect(() => {
    if (returned.current === key) return;
    const homeNavigation = pathname === '/' && key !== initialKey.current;
    const elsewhere =
      previousPath.current !== pathname &&
      !(homeNavigation && !byHistory && landingSection(state?.section)) &&
      !(
        pickedInSwitch(pathname, state, byHistory) &&
        sameSwitch(previousPath.current, pathname)
      );
    if (!elsewhere) {
      // Left where the switch was: not scrolled from there, it is gone back to at the same place.
      if (previousPath.current !== pathname) notePlace(key, window.scrollY);
      return;
    }
    atTop.current = key;
    window.scrollTo({
      top: keptPlace({ pathname, key }, byHistory),
      behavior: 'instant',
    });
  }, [pathname, state, key, byHistory]);
  useEffect(() => {
    let cancelScroll: (() => void) | undefined;
    const lobbyTitle = /^\/lobbies\/\d+\/tasks\/\d+$/.test(pathname)
      ? 'Edytor Java'
      : /^\/lobbies\/\d+\/submissions\/\d+$/.test(pathname)
        ? 'Rozwiązanie'
        : /^\/lobbies\/\d+$/.test(pathname)
          ? 'Lobby'
          : /^\/profile\/tasks\/\d+$/.test(pathname)
            ? 'Edytuj zadanie'
            : undefined;
    document.title = tabTitle(
      pathname,
      titles[pathname] ?? lobbyTitle ?? 'Nie znaleziono strony',
    );
    if (returned.current === key) {
      returned.current = null;
      previousPath.current = pathname;
      if (titleLeft.current) document.title = titleLeft.current;
      return;
    }
    const homeNavigation = pathname === '/' && key !== initialKey.current;
    const landing =
      homeNavigation && !byHistory ? landingSection(state?.section) : undefined;
    // Picked in the switch between the profile's categories, or between the two documents, or
    // stepped to with the arrows over a solution, the page stays where it was scrolled and the
    // focus on the switch: only the panel under it changes (usePanelSwitch). Another link there
    // (the footer's, one in the text) opens it from the top. Between the lobby section's pages the
    // browser's back and forward are such a pick too, whichever link first led to the page gone to.
    const withinSwitch =
      pickedInSwitch(pathname, state, byHistory) &&
      sameSwitch(previousPath.current, pathname);
    if (atTop.current === key) {
      atTop.current = null;
      // A screen that asks for one thing (the password, the code) starts in its field.
      (
        document.querySelector<HTMLElement>('[data-first-field]') ??
        document.getElementById('main')
      )?.focus({ preventScroll: true });
    } else if (
      byHistory &&
      withinSwitch &&
      isLobbyCategory(pathname) &&
      previousPath.current !== pathname
    ) {
      // What had the focus may have gone with the page left: it is on the new page, as after any
      // change of page, only without moving it.
      document.getElementById('main')?.focus({ preventScroll: true });
    }
    if (landing) {
      landing.section.focus({ preventScroll: true });
      cancelScroll = scrollToSection(landing.target, landing.centered);
    } else if (
      homeNavigation &&
      !byHistory &&
      state?.scrollToTop === true &&
      previousPath.current === pathname
    ) {
      // The logo, picked on the home page itself: back up it glides, as to any of its sections.
      document.getElementById('main')?.focus({ preventScroll: true });
      cancelScroll = scrollToTop();
    }
    previousPath.current = pathname;
    return cancelScroll;
  }, [pathname, state, key, byHistory]);
  return null;
}
