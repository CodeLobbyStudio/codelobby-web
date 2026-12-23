import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../ErrorBoundary';
import { RootMark } from '../RootMark';
import { AuthBackdrop } from '../components/AuthBackdrop';
import { HistoryMove } from '../historyMove';
import { isPlainClick, useTransitionNavigate } from '../pageTransition';
import { Icon } from '../../shared/components/Icon';
import { followScroll, heightOfPage, placeOf } from '../../shared/pagePlace';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { takeNotice } from '../../features/auth/notice';
import { session, useSession } from '../../features/auth/session';
import { LogoutPage } from '../../features/auth/LogoutPage';
import { foldSheet } from '../../features/auth/sheet';
import { LOGOUT_PATH, type LogoutOver } from '../../features/auth/logoutScreen';
import { loadCreateLobbyPage } from '../../features/lobby/createLobbyModule';
import { warmLobbies } from '../../features/lobby/lobbyAhead';
import { isLobbyCategory } from '../../features/lobby/lobbyPaths';
import { homeSections } from '../homeSections';
import { lettersAhead } from '../lettersAhead';
import { paintedAhead } from '../paintedAhead';
import { homeAhead, homeSeen, towardsHome } from '../homeAhead';
import { putsAside, useScrollbarRoom } from './scrollbarRoom';
import { landingTop } from '../landingSection';
import { glideGoesOn } from '../scrollToSection';
import { softAtRest } from '../softAtRest';
import { followGround, type HeaderOver } from './headerGround';

/** How long the pointer rests on a link before what it opens is fetched: not just passing by. */
const INTENT_MS = 60;
import { plannedPages } from '../sitePages';
import { methodPath, teachersPath } from '../pages/guide/guides';
import { legal } from '../pages/legal/legalInfo';
import {
  isProfileCategory,
  profileOperationPattern,
} from '../pages/profile/paths';

/** The lit link of the header's row: "Lobby", a section of the home page or a page of the site. */
const litLink = 'a[aria-current]';

/** How long the header's change of look takes, and a little more (styles.css: data-turns). */
const headerTurnMs = 620;

/** The logo's sign: under the pointer the brackets open. */
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m8.5 7-5 5 5 5" />
      <path d="m13.6 5-3.2 14" />
      <path d="m15.5 7 5 5-5 5" />
    </svg>
  );
}

/**
 * On a phone the links scroll sideways in one row: a lit link out of sight (or at the faded edge)
 * is brought to the row's middle, gliding when the highlight glides.
 */
function reveal(row: HTMLElement, link: HTMLElement, glide: boolean) {
  if (row.scrollWidth <= row.clientWidth) return;
  const box = row.getBoundingClientRect();
  const lit = link.getBoundingClientRect();
  if (lit.left >= box.left + 24 && lit.right <= box.right - 24) return;
  row.scrollTo({
    left: row.scrollLeft + lit.left - box.left - (box.width - lit.width) / 2,
    behavior:
      glide && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'smooth'
        : 'auto',
  });
}

export function SiteShell({
  logout,
}: {
  /**
   * "Wylogować się?" is open (App.tsx): over the page it was opened on (that page is this
   * location, kept covered), or on its own (opened directly).
   */
  logout?: 'over-page' | 'alone';
}) {
  const signed = useSession();
  const { status } = signed;
  const userId = signed.status === 'authenticated' ? signed.user.id : null;
  /**
   * „Moje lobby” got ready as the pointer rests on its link, the focus comes to it or it is
   * pressed, some 100–300 ms before the click: the section then opens with its list.
   */
  const intent = useRef(0);
  useEffect(() => () => window.clearTimeout(intent.current), []);
  const towardsLobbies = (after = 0) => {
    window.clearTimeout(intent.current);
    if (userId === null || window.location.pathname === '/lobbies') return;
    intent.current = window.setTimeout(() => void warmLobbies(userId), after);
  };
  const navigate = useTransitionNavigate();
  /** The header's links: the whole page dissolves into the next one, the header with it. */
  const follow =
    (to: string, options?: { replace?: boolean; state?: unknown }) =>
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainClick(event) || to === window.location.pathname) return;
      event.preventDefault();
      navigate(to, options, 'page-transition-dissolve');
    };
  const location = useLocation();
  const { pathname, state, key } = location;
  const isHome = pathname === '/';
  const signedIn = status === 'authenticated';
  // A session was opened here and is just being asked for (a reload): the header has the person's
  // own buttons from its first picture, not the guest's for a moment.
  const ownHeader = signedIn || status === 'initializing';
  // From any page the way may go on to the lobby section.
  useEffect(() => (signedIn ? lettersAhead() : undefined), [signedIn]);
  // What the graphics card has to make for the first clicks is made ahead, once this page stands (the home
  // page comes in for two seconds).
  useEffect(() => paintedAhead(isHome ? 2300 : 700, isHome), [isHome]);
  // So is the home page's writing, on any other page.
  useEffect(() => (isHome ? homeSeen() : homeAhead(900)), [isHome]);
  useEffect(() => {
    if (isHome) return;
    const signs = ['pointerover', 'focusin', 'pointerdown'] as const;
    for (const sign of signs)
      document.addEventListener(sign, towardsHome, { passive: true });
    return () => {
      for (const sign of signs) document.removeEventListener(sign, towardsHome);
    };
  }, [isHome]);
  // Logowanie (the address, the password, the code; also on the way back from Google, GitHub or
  // Microsoft), potwierdzanie adresu, odzyskiwanie hasła, wylogowanie and the profile's operations
  // (a new address, the password, signing out everywhere, deleting the account): one family of
  // screens, with only the way home in place of the header.
  const inAuth =
    Boolean(logout) ||
    /^\/(?:(?:login|register)(?:\/(?:email|password))?|login\/(?:code|google|github|microsoft)|verify-email|reset-password)\/?$/i.test(
      pathname,
    ) ||
    profileOperationPattern.test(pathname);
  const inAccount =
    !logout &&
    !inAuth &&
    signedIn &&
    (pathname === '/profile' ||
      pathname.startsWith('/profile/') ||
      pathname.startsWith('/lobbies') ||
      pathname.startsWith('/dev/'));
  // The first time a page with the faint blur is come to: the blur waits until the page is at rest.
  // (Opened directly, an account page has it only once the session is back.)
  useLayoutEffect(() => softAtRest(), [pathname, inAccount]);
  // The footer: on the site's pages and the profile's four categories (the same links on each);
  // not on the sign-in screens, nor in the account's working pages (lobbies, the task editor).
  // The shell is a column at least as tall as the window, so on a short page it sits at the
  // window's foot and on a long one after the content (styles.css: .site-shell).
  const withFooter =
    !inAuth &&
    (!inAccount || isProfileCategory(pathname) || isLobbyCategory(pathname));
  // The header stays at the top on every page that has it (the landing page, the account, the
  // documents and Kontakt), as on any site; only the sign-in screens go without it.
  const stickyHeader = !inAuth;
  // Said on <html>, its height is handed down to every element: under „Wylogować się?” it stays as it is,
  // or the page put aside there would be worked out anew both ways.
  const keepsHeight = stickyHeader || logout === 'over-page';
  const scrollbar = useScrollbarRoom();
  const logoutPending = useRef(false);
  const header = useRef<HTMLElement>(null);
  // Signed out once home is on screen: leaving the protected page first, so that its redirect to
  // "Logowanie" cannot win.
  useLayoutEffect(() => {
    if (pathname === '/' && !logout && logoutPending.current) {
      logoutPending.current = false;
      // A word left for a sign-out by the server ("the account was deleted…") is not about this one.
      takeNotice();
      session.logout();
    }
  }, [pathname, logout]);

  useLayoutEffect(() => {
    const element = header.current;
    if (!keepsHeight || !element) return;
    const rootStyle = document.documentElement.style;
    const updateHeight = () => {
      // Hidden, over the page put aside: that one is measured by it still.
      if (!element.offsetHeight) return;
      const height = `${element.offsetHeight}px`;
      if (rootStyle.getPropertyValue('--sticky-header-height') !== height)
        rootStyle.setProperty('--sticky-header-height', height);
    };
    updateHeight();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateHeight)
        : undefined;
    observer?.observe(element);
    // Said on <html> it stays, also on a page without the header (the editor, signing in): taken away and said
    // again on the way back, it had every element of that page worked out twice. Those pages leave no room for it
    // themselves (styles.css: html).
    return () => observer?.disconnect();
  }, [keepsHeight]);

  // The way in and the two ways out of "Wylogować się?": the whole picture cross-fades.
  function openLogout() {
    const over: LogoutOver = { background: location, scrollY: window.scrollY };
    navigate(LOGOUT_PATH, { state: over }, 'page-transition-fade');
  }
  function cancelLogout() {
    // Back to the covered page; opened directly, there is none: home.
    if (logout === 'over-page') navigate(-1, undefined, 'page-transition-fade');
    else navigate('/', { replace: true }, 'page-transition-dissolve');
  }
  function confirmLogout() {
    logoutPending.current = true;
    navigate('/', { replace: true }, 'page-transition-dissolve');
  }
  const [initialKey] = useState(key);
  const byHistory = useContext(HistoryMove);
  // A section picked in the header (not one saved in the history: Back puts the page where it was
  // left, wherever that is).
  const selectedSection =
    isHome &&
    !byHistory &&
    key !== initialKey &&
    typeof state?.section === 'string'
      ? (state.section as string)
      : undefined;
  /** The logo picked there: on the way up no link is lit, not each of them in turn. */
  const selectedTop =
    isHome && !byHistory && key !== initialKey && state?.scrollToTop === true;
  // The landing page's section in view lights its link in the header, however the page got there:
  // the last section whose top has passed the middle of the screen (the last one at the very
  // bottom); none until the page is scrolled. A section picked in the header is lit at once and stays lit
  // while the page glides to it, not the ones passed on the way; once it is in view, or when the
  // person scrolls by hand, the link follows the page again.
  const [sectionInView, setSectionInView] = useState<string>();
  const [letGoKey, setLetGoKey] = useState<string>();
  const [over, setOver] = useState<HeaderOver>('mist');
  const onHome = isHome && !logout;
  // The header has two looks on the home page: dark words by day (the mist and the light part), and by
  // night the look of every other page. From one to the other it goes softly (styles.css: data-turns):
  // by „night”, on the page being scrolled, or with the „page”, where that is changed without a
  // picture of the old one to dissolve.
  // Said in the same render as the new look: set any later, a page asking for its sizes as it comes
  // in would have the browser change some of the header at once.
  const look = !onHome ? 'page' : over === 'dark' ? 'night' : 'day';
  const [turn, setTurn] = useState<{
    look: string;
    onHome: boolean;
    kind?: 'night' | 'page';
  }>({ look, onHome });
  // Come to at one of its sections, it is dark there from its first picture (all but the first, the films).
  if (onHome && !turn.onHome)
    setOver(
      selectedSection && selectedSection !== homeSections[0]!.id
        ? 'dark'
        : 'mist',
    );
  if (turn.look !== look || turn.onHome !== onHome)
    setTurn({
      look,
      onHome,
      // Come back to by the browser's back, a page may stand scrolled: still the same change.
      kind: turn.onHome !== onHome || turn.kind === 'page' ? 'page' : 'night',
    });
  useEffect(() => {
    if (!turn.kind) return;
    const timer = window.setTimeout(
      () => setTurn((now) => ({ ...now, kind: undefined })),
      headerTurnMs,
    );
    return () => window.clearTimeout(timer);
  }, [turn]);
  const landing = useRef<string>(undefined);
  useLayoutEffect(() => {
    landing.current = selectedSection;
  }, [selectedSection]);
  // Before the page is painted: come back to where it was left, it may stand anywhere.
  useLayoutEffect(() => {
    if (!onHome) return;
    const element = header.current;
    if (!element) return;
    return followGround(element, setOver, landingTop(landing.current));
  }, [onHome]);
  useEffect(() => {
    if (!isHome || logout) return;
    let frame = 0;
    let { scrollY, innerHeight } = window;
    const update = () => {
      frame = 0;
      const middle = scrollY + innerHeight / 2;
      const atBottom = scrollY + innerHeight >= heightOfPage() - 2;
      let current: string | undefined;
      for (const { id } of homeSections) {
        const section = document.getElementById(id);
        if (section && placeOf(section).top <= middle) current = id;
      }
      if (atBottom) current = homeSections.at(-1)?.id;
      // The films already reach the middle of the screen there.
      if (scrollY < 40) current = undefined;
      setSectionInView(current);
      if (selectedSection && current === selectedSection) setLetGoKey(key);
      if (selectedTop && !current) setLetGoKey(key);
    };
    const schedule = () => {
      frame ||= window.requestAnimationFrame(update);
    };
    const letGo = () => {
      setLetGoKey(key);
      schedule();
    };
    // The page still glides to it: the wheel only runs down from before the click.
    const letGoByWheel = () => {
      if (!glideGoesOn()) letGo();
    };
    schedule();
    const leave = followScroll((top, height) => {
      scrollY = top;
      innerHeight = height;
      schedule();
    });
    window.addEventListener('wheel', letGoByWheel, { passive: true });
    window.addEventListener('touchstart', letGo, { passive: true });
    window.addEventListener('keydown', letGo);
    return () => {
      window.cancelAnimationFrame(frame);
      leave();
      window.removeEventListener('wheel', letGoByWheel);
      window.removeEventListener('touchstart', letGo);
      window.removeEventListener('keydown', letGo);
    };
  }, [isHome, logout, key, selectedSection, selectedTop]);
  const activeSection =
    !isHome || logout
      ? undefined
      : (selectedSection || selectedTop) && letGoKey !== key
        ? selectedSection
        : sectionInView;
  const navigation = useRef<HTMLElement>(null);
  // On a phone the links scroll sideways in one row: the lit one is kept in sight, also once the
  // row has its final size (a later call only follows the row, it does not cut a glide short).
  useLayoutEffect(() => {
    const row = navigation.current;
    if (!row) return;
    const show = (glide: boolean) => {
      const lit = row.querySelector<HTMLElement>(litLink);
      if (lit) reveal(row, lit, glide);
    };
    show(true);
    let observed = false;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            // The first call only reports the size it has now.
            if (observed) show(false);
            observed = true;
          })
        : undefined;
    observer?.observe(row);
    return () => observer?.disconnect();
  }, [activeSection, pathname]);
  return (
    <div
      className={`site-shell${inAccount ? ' site-shell--account' : ''}${inAuth ? ' site-shell--auth' : ''}`}
      style={inAuth ? { marginInlineStart: scrollbar } : undefined}
    >
      {inAccount && <RootMark has="account-shell" />}
      {inAuth && <RootMark has="auth-shell" />}
      {/* Without an entry in the history: a new one has no state, and the state is what the
          sign-in steps and the page kept under „Wylogować się?” stand on. */}
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          const main = document.getElementById('main');
          main?.scrollIntoView();
          main?.focus({ preventScroll: true });
        }}
      >
        Przejdź do treści
      </a>
      <header
        ref={header}
        className={
          stickyHeader ? 'site-header site-header--sticky' : 'site-header'
        }
        data-over={onHome ? over : undefined}
        data-turns={turn.kind}
        hidden={inAuth}
      >
        <i className="header-ground" />
        <div className="header-inner">
          <Link
            className="brand"
            to="/"
            replace={isHome}
            state={{ scrollToTop: true }}
            onClick={follow('/', { state: { scrollToTop: true } })}
            aria-label="CodeLobby — strona główna"
          >
            <BrandMark />
            <span>CodeLobby</span>
          </Link>
          <nav
            ref={navigation}
            id="main-navigation"
            aria-label="Nawigacja główna"
          >
            {/* "Lobby" first, the home page's sections in their order, then the site's own pages. */}
            <NavLink
              to="/lobbies"
              onPointerEnter={() => towardsLobbies(INTENT_MS)}
              onPointerLeave={() => window.clearTimeout(intent.current)}
              onPointerDown={() => towardsLobbies()}
              onFocus={() => towardsLobbies()}
              onClick={follow('/lobbies')}
            >
              Lobby
            </NavLink>
            {homeSections.map(
              ({ id, label }) =>
                label && (
                  <Link
                    key={id}
                    to="/"
                    replace={isHome}
                    state={{ section: id }}
                    onClick={follow('/', { state: { section: id } })}
                    aria-current={activeSection === id ? 'location' : undefined}
                  >
                    {label}
                  </Link>
                ),
            )}
            <NavLink to={teachersPath} onClick={follow(teachersPath)}>
              Dla prowadzących
            </NavLink>
            {import.meta.env.DEV &&
              plannedPages.map(({ label, path }) => (
                <NavLink key={path} to={path} onClick={follow(path)}>
                  {label}
                </NavLink>
              ))}
          </nav>
          <div className="header-actions">
            {ownHeader ? (
              <Link
                className="header-text-action"
                to={LOGOUT_PATH}
                data-logout-trigger=""
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  openLogout();
                }}
              >
                <span className="header-label">Wyloguj się</span>
              </Link>
            ) : (
              <NavLink
                className="header-text-action"
                to="/login"
                onClick={follow('/login')}
              >
                <span className="header-label">Zaloguj się</span>
              </NavLink>
            )}
            <NavLink
              className="codelobby-button button--primary header-pill-action"
              to={ownHeader ? '/profile' : '/register'}
              onClick={follow(ownHeader ? '/profile' : '/register')}
            >
              <span className="header-label">
                {ownHeader ? 'Profil' : 'Załóż konto'}
              </span>
            </NavLink>
          </div>
        </div>
      </header>
      {inAuth && (
        <Link
          className="auth-home"
          to="/"
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            // The panel folds back up first, as on every way out of these screens.
            foldSheet(() => navigate('/'));
          }}
        >
          <Icon name="arrowLeft" /> Wróć na stronę główną
        </Link>
      )}
      <main id="main" tabIndex={-1}>
        {inAuth && <AuthBackdrop />}
        {logout && (
          <div className="public-layout">
            <LogoutPage onConfirm={confirmLogout} onCancel={cancelLogout} />
          </div>
        )}
        {/*
          The page. Under "Wylogować się?" it stays as it is, only covered (unseen, out of reach,
          taking no room): what was typed in it and its own state wait there for "Anuluj".
        */}
        <div
          className="site-page"
          data-covered={logout === 'over-page' ? '' : undefined}
          // Said to every element of the page, it had each worked out anew.
          inert={logout === 'over-page' && !putsAside}
        >
          {logout === 'over-page' && <RootMark has="covered-page" />}
          {/*
            Reset rather than remount on navigation: a remount would rebuild the
            account layout (panel and sidebar) on every Lobby ↔ Profil switch.
            Account pages still remount per path inside AccountLayout.
          */}
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      {withFooter && (
        <footer className="site-footer code-lobby-footer">
          {/* Quiet: the logo is in the header already; here who runs the site, and the links. */}
          <div className="footer-inner">
            <div className="footer-copyright">
              <p>© 2026 CodeLobby</p>
              <p>
                Serwis prowadzi {legal.operator}, Wrocław.
                <br />
                Korzystanie jest bezpłatne.
              </p>
            </div>
            <nav className="footer-links" aria-label="Informacje">
              <div>
                <p>Lobby</p>
                {/* The lobby section enters by itself, with its list or its form got ready. */}
                <TransitionLink
                  to="/lobbies/new"
                  plain
                  ahead={signedIn ? loadCreateLobbyPage : undefined}
                >
                  Utwórz lobby
                </TransitionLink>
                <TransitionLink to="/lobbies/join" plain>
                  Dołącz kodem
                </TransitionLink>
                <TransitionLink
                  to="/lobbies"
                  plain
                  onPointerEnter={() => towardsLobbies(INTENT_MS)}
                  onPointerLeave={() => window.clearTimeout(intent.current)}
                  onPointerDown={() => towardsLobbies()}
                  onFocus={() => towardsLobbies()}
                >
                  Moje lobby
                </TransitionLink>
              </div>
              <div>
                <p>Przewodnik</p>
                <TransitionLink to={teachersPath}>
                  Dla prowadzących
                </TransitionLink>
                <TransitionLink to={methodPath}>
                  Jak mierzymy szybkość
                </TransitionLink>
                <TransitionLink to={`${teachersPath}#dane-i-bezpieczenstwo`}>
                  Dane i bezpieczeństwo
                </TransitionLink>
              </div>
              <div>
                <p>Informacje</p>
                <TransitionLink to="/regulamin">Regulamin</TransitionLink>
                <TransitionLink to="/polityka-prywatnosci">
                  Polityka prywatności
                </TransitionLink>
                {/* Kontakt enters by itself: no cross-fade (TransitionLink, plain). */}
                <TransitionLink to="/kontakt" plain>
                  Kontakt
                </TransitionLink>
              </div>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
