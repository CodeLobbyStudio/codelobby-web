import { flushSync } from 'react-dom';
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom';
import { aheadMs, canGoDark, coverHeader, goDark, goLight } from './dark';
import { foldLifted } from './liftedPanel';
import { profileOperationPattern } from './pages/profile/paths';
import { LOGOUT_PATH } from '../features/auth/logoutScreen';
import { session } from '../features/auth/session';
import { isLobbyCategory } from '../features/lobby/lobbyPaths';
import { isGuide } from './pages/guide/guides';
import {
  goWithPage,
  opensWindow,
  restInPlace,
  windowLooks,
  windowMotion,
} from './windowMorph';

type TransitionDocument = Document & {
  startViewTransition?: (update: () => Promise<void>) => {
    ready: Promise<void>;
    finished: Promise<void>;
    skipTransition: () => void;
  };
};

/** How long a page change may hold the old picture while the new page loads. */
const READY_TIMEOUT_MS = 700;

let renderedKey: string | undefined;
let renderedPath: string | undefined;
/** Transitions still running; the header's parts carry their names only while one does. */
let running = 0;

/** RouteEffects reports each location React has put on screen. */
export function noteRenderedLocation(key: string, path?: string) {
  renderedKey = key;
  renderedPath = path;
}

/** Nothing has been on screen yet: the page being rendered is the one the site was opened on. */
export function isFirstPage() {
  return renderedKey === undefined;
}

/**
 * Safari 26, and with it every browser on an iPhone, may go down with the whole page over the pictures of a
 * page change: for one when it is asked for the document's animations once a named part has left with its page
 * (github.com/facebook/react/issues/35336), and in its engine we saw it without that too. So there the pages
 * change by themselves, each with its own entrance, and to the home page and from it through the dark.
 * To be tried again on a real iPhone and Mac before this is taken out.
 */
const picturesCrash = typeof window !== 'undefined' && 'GestureEvent' in window;

/** Whether a page change may animate: the browser can, and nobody asked for less motion. */
export function canAnimate() {
  return (
    typeof document !== 'undefined' &&
    !picturesCrash &&
    typeof (document as TransitionDocument).startViewTransition ===
      'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * The new page is worth a picture once it is rendered and has its data (no spinner). The code
 * editor may still be starting: it appears while the new page fades in.
 */
function pageReady(previousKey: string | undefined, kind?: TransitionKind) {
  const { busy, wanted } = (kind && readiness[kind]) ?? {};
  return (
    renderedKey !== previousKey &&
    // Not the empty moment on the way to the sign-in screen (RequireSession).
    !document.querySelector('[data-redirecting]') &&
    // Nobody waits for the page kept under „Wylogować się?”, nor for a part of a page ([data-aside])
    // that loads by itself.
    !document.querySelector(
      '.loading-indicator:not([data-covered] *, [data-aside] *)',
    ) &&
    !(busy && document.querySelector(busy)) &&
    !(wanted && !document.querySelector(wanted))
  );
}

/**
 * Waits for pageReady with timers: while a view transition holds the old picture the browser
 * runs no animation frames.
 */
function whenReady(
  previousKey: string | undefined,
  kind?: TransitionKind,
  /** Something the new page is better without when it is seen, waited for only so long (ms). */
  rather?: { without: string; ms: number },
) {
  return new Promise<void>((resolve) => {
    const started = performance.now();
    const check = () => {
      const waited = performance.now() - started;
      if (
        (pageReady(previousKey, kind) &&
          (!rather ||
            waited > rather.ms ||
            !document.querySelector(rather.without))) ||
        waited > READY_TIMEOUT_MS
      )
        resolve();
      else setTimeout(check, 16);
    };
    check();
  });
}

/**
 * Parts that fade out and in on a page change (named in styles.css) unless they read the same on
 * the new page: the header's buttons, and on the sign-in screens the title, the links at the foot,
 * the sign-in buttons, the other way in and the form's fields.
 */
const LABELS = [
  'app-action-label',
  'app-primary-label',
  'auth-title',
  'auth-nav',
  'auth-methods',
  'auth-other',
  'auth-field-email',
  'auth-field-code',
  'auth-password-label',
  'auth-password-input',
  'auth-field-aside',
  'auth-submit-label',
];
/** Parts that stay put whenever both pages have them (the main button: only its words change). */
const PAIRS = ['auth-submit'];
/**
 * Parts with a motion of their own when only one page has them: the sign-in screens' white panel
 * and the way home in their corner.
 */
const PRESENCE = ['auth-sheet', 'auth-home'];
const LABEL_ELEMENTS = [
  '.header-label',
  '.auth-home',
  '.sign-in-screen .auth-panel',
  '.auth-heading h1',
  '.auth-nav',
  '.auth-methods',
  '.auth-other',
  '.auth-form .form-field',
  '.auth-form .form-field label',
  '.auth-form .form-field-with-action',
  '.auth-form > .codelobby-button',
  '.auth-forgot-link',
  '.form-field-aside .field-hint',
  '.auth-button-label',
].join(', ');

const headerSlideMs = 260;

/** Where the header is, on a phone: scrolled, it has its first row out of the window (styles.css: --header-tucks). */
const headerTop = () =>
  window.matchMedia?.('(pointer: coarse)').matches
    ? siteHeader()?.getBoundingClientRect().top
    : undefined;

/**
 * The header stands over the dark, in full light: the row of it that went out as the page was scrolled does not come
 * back at once, but slides in from there. The new page takes its place in some frame of the change: this looks for it
 * before each is drawn, until the function given back is called.
 */
function slideHeader() {
  const stood = headerTop();
  if (stood === undefined) return () => undefined;
  let frame = requestAnimationFrame(function look() {
    const way = stood - (headerTop() ?? stood);
    if (Math.abs(way) < 1) {
      frame = requestAnimationFrame(look);
      return;
    }
    if (headerIsLight()) return;
    siteHeader()?.animate([{ translate: `0 ${way}px` }, { translate: '0 0' }], {
      duration: headerSlideMs,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  });
  return () => cancelAnimationFrame(frame);
}

/** The text of each animated label, found by its transition name. */
function labelTexts() {
  const texts = new Map<string, string>();
  for (const label of document.querySelectorAll<HTMLElement>(LABEL_ELEMENTS)) {
    const name = getComputedStyle(label).getPropertyValue(
      'view-transition-name',
    );
    if (
      LABELS.includes(name) ||
      PAIRS.includes(name) ||
      PRESENCE.includes(name)
    )
      texts.set(name, label.textContent ?? '');
  }
  return texts;
}

/**
 * What was clicked goes away with its page. Taken out while it still has the focus, it made the browser
 * work out the styles of the whole old page once more, for nothing. (The screens laid over a page keep
 * it: the focus comes back there.)
 */
function letGoOfClicked(kind: string | undefined) {
  if (kind && /-(?:fade|step|auth)$/.test(kind)) return;
  const clicked = document.activeElement;
  if (
    clicked instanceof HTMLAnchorElement ||
    clicked instanceof HTMLButtonElement
  )
    clicked.blur();
}

/**
 * To the home page and from it, to the profile and from it, to „Wylogować się?” and back: the page left goes out into the dark at once,
 * the other is built there and comes out of it (dark.ts). Nothing else is done to either, so nothing has to be pictured or named.
 */
let throughs = 0;
/** By so much (ms) a panel that was held folds up before the page under it comes out, as after „Anuluj”. */
const foldsAheadMs = 140;
async function throughDark(
  change: () => Promise<void> | void,
  /** The new page has the dark header too: where the one left has it, the header stands. */
  darkHeader: boolean,
  kind: TransitionKind = 'page-transition-dissolve',
) {
  const root = document.documentElement;
  running += 1;
  root.classList.add('page-transition', kind);
  const key = historyKey();
  const mine = ++throughs;
  // A white panel being left (sheet.ts): it folds up over the page that comes out under it.
  const folds = root.classList.contains('page-transition-fold');
  // Signed in: the panel stands („Logowanie…”) until the page has been drawn, and folds up then.
  const holds = folds && root.classList.contains('page-transition-hold');
  const fold = folds ? foldLifted(holds) : undefined;
  // Back from Google or GitHub, or from a link in an e-mail: the window is dark already, and as new to the page.
  const signedIn = holds || (!folds && isSignIn(window.location.pathname));
  let coming: CSSAnimation[] = [];
  // A page kept under „Wylogować się?” comes back as it was: nothing in it begins anew.
  const kept = document.querySelector('.site-page[data-covered] h1');
  await goDark(darkHeader && !headerIsLight(), folds || signedIn);
  try {
    // Another way was taken meanwhile: that one counts.
    if (mine === throughs && historyKey() === key) {
      const since = Number(document.timeline?.currentTime ?? 0);
      const left = slideHeader();
      await change();
      left();
      if (headerIsLight()) coverHeader();
      await readyToCome();
      const flows = await drawn();
      if (!kept?.isConnected) coming = begunSince(since);
      if (signedIn && flows) await rehearse(coming);
    }
  } finally {
    fold?.();
    // Two white panels are not seen through each other: the one left is half folded before the other opens.
    if (holds && mine === throughs)
      await new Promise((on) => setTimeout(on, foldsAheadMs));
    for (const animation of coming) animation.currentTime = aheadMs;
    // One asked for since then goes on in this dark, and brings the light.
    if (mine === throughs) await goLight(headerIsLight());
    running -= 1;
    if (!running)
      root.classList.remove(
        'page-transition',
        'page-transition-dissolve',
        'page-transition-unfold',
        'page-transition-fade',
        'page-transition-fold',
        'page-transition-hold',
      );
  }
}

const historyKey = () =>
  ((window.history.state ?? {}) as { key?: string }).key ?? '';

/** Two frames so close together (ms): the new page is drawn, and the graphics card is free again. */
const flowingMs = 24;
/** The dark never waits for that longer (ms). */
const drawnMs = 400;

/**
 * The new page is on the graphics card. While that is still busy with its first picture the browser asks for no
 * more frames, or late ones; the light would come in the same broken steps.
 */
const drawn = (frames = 2, ms = drawnMs) =>
  new Promise<boolean>((go) => {
    const until = performance.now() + ms;
    let last = performance.now();
    let flowing = -1;
    const next = () => {
      const now = performance.now();
      flowing = now - last < flowingMs ? flowing + 1 : 0;
      last = now;
      if (flowing >= frames || now > until) go(flowing >= frames);
      else requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  });

/**
 * What the new page began in the dark (its words rising, its window opening) begins as it is seen. Not the
 * header: it has its look for this place already (readyToCome), and going over to it again it shone white.
 */
const begunSince = (since: number) =>
  // Not the document's: that question can crash the page in Safari (picturesCrash).
  (document.body.getAnimations?.({ subtree: true }) ?? []).filter(
    (animation): animation is CSSAnimation =>
      animation instanceof CSSAnimation &&
      animation.timeline === document.timeline &&
      (animation.startTime === null || Number(animation.startTime) >= since) &&
      !(animation.effect as KeyframeEffect | null)?.target?.closest(
        '.site-header, .page-lifted',
      ),
  );

/** Moments of a white panel's opening that look different to the graphics card: fading in, its words coming, at its end. */
const moments = [260, 450, 800];
/** The person waits meanwhile: for no longer than this (ms), and not at all where the frames do not flow anyway. */
const rehearsalMs = 200;
/** Once for the whole visit. Whether the card has it all from an earlier one cannot be told. */
let rehearsed = false;
/** So many frames in a row, not two: the browser sends a few on ahead of a graphics card still busy. */
const rehearsedFrames = 4;

/**
 * The first page after signing in is the first one with the site's header and its white panels: the graphics card
 * makes some fifteen little programs to draw them, 20–90 ms each, and the whole screen waits, 150 ms at a time.
 * So a few moments of its opening are drawn once in the dark, while the panel left still stands („Logowanie…”).
 */
async function rehearse(coming: CSSAnimation[]) {
  if (!coming.length || rehearsed) return;
  rehearsed = true;
  const until = performance.now() + rehearsalMs;
  for (const moment of moments) {
    const left = until - performance.now();
    if (left <= 0) return;
    for (const animation of coming) animation.currentTime = moment;
    await drawn(rehearsedFrames, left);
  }
}

/** The header has dark words on a light ground: only on the home page's light part. */
const headerIsLight = () =>
  !!document.querySelector(
    '.site-header:is([data-over="mist"], [data-over="light"])',
  );

/** How long a page may wait for its first picture to be unpacked. */
const PICTURE_TIMEOUT_MS = 250;

/**
 * Makes the new page ready for its picture (page-transition-dissolve): the header has its look for this place at once, not
 * going over to it (come to in the middle of the home page, it shone white for a moment), and the page's
 * big picture is unpacked, or it would show up a moment after the rest.
 */
async function readyToCome() {
  for (const animation of document
    .querySelector('.site-header')
    ?.getAnimations?.({ subtree: true }) ?? [])
    if ('transitionProperty' in animation) animation.finish();
  await Promise.race([
    Promise.all(
      [...document.querySelectorAll<HTMLImageElement>('img[data-first]')].map(
        (picture) => picture.decode?.().catch(() => undefined),
      ),
    ),
    new Promise((go) => setTimeout(go, PICTURE_TIMEOUT_MS)),
  ]);
}

/**
 * The frame a page keeps around what changes (data-page-frame on it, e.g. the documents' page with
 * its switch between Regulamin and Polityka prywatności), not counting a page kept covered.
 */
function pageFrame() {
  return (
    document
      .querySelector('[data-page-frame]:not([data-covered] *)')
      ?.getAttribute('data-page-frame') ?? undefined
  );
}

/**
 * Turns what is on screen into what the change puts there (View Transitions); see styles.css.
 * `kind` marks a particular sort of change on <html> while it runs (page-transition-step).
 */
function animateChange(
  change: () => Promise<void> | void,
  kind?: string,
  /** The same header on both pages: one picture, not one more for each of its parts. */
  wholeHeader = false,
) {
  const root = document.documentElement;
  running += 1;
  root.classList.add('page-transition');
  root.classList.toggle('page-transition-whole-header', wholeHeader);
  if (kind) root.classList.add(kind);
  // A row opening into its page, or closing back.
  const asWindow = kind !== undefined && opensWindow(kind);
  let was: ReturnType<typeof windowLooks> | undefined;
  if (asWindow) root.classList.add('page-transition-window');
  // A header pictured as one has no parts of its own, nor have such pages any other: nothing to ask for (what the
  // class just given comes to would have to be worked out for it, in the first frame after the click).
  const labels = () => (wholeHeader ? new Map<string, string>() : labelTexts());
  const before = labels();
  const wasLight = headerIsLight();
  const frame = kind ? undefined : pageFrame();
  const transition = (document as TransitionDocument).startViewTransition!(
    async () => {
      // What it was, exactly as pictured: the page may have been scrolled until this moment.
      if (asWindow) was = windowLooks(kind, '[data-opening]');
      letGoOfClicked(kind);
      await change();
      if (kind === 'page-transition-dissolve') await readyToCome();
      // A label that reads the same on the new page (e.g. "Profil" from the home page to the
      // terms, "Podaj hasło" over another address) simply stays; only a changing one ("Profil" to
      // "Run", "Podaj hasło" to "Sprawdź skrzynkę") fades out and in.
      const after = labels();
      // The header's picture changes with the page's: out with the old one, in with the new. Where
      // it looks the same on both, it stands.
      const light = headerIsLight();
      root.classList.toggle('page-transition-to-light', light);
      root.classList.toggle('page-transition-same-header', light === wasLight);
      // Between two pages in the same frame only what is inside it changes (a short fade).
      root.classList.toggle(
        'page-transition-same-frame',
        frame !== undefined && frame === pageFrame(),
      );
      for (const name of LABELS)
        root.classList.toggle(
          `page-transition-same-${name}`,
          before.has(name) && before.get(name) === after.get(name),
        );
      for (const name of PAIRS)
        root.classList.toggle(
          `page-transition-pair-${name}`,
          before.has(name) && after.has(name),
        );
      for (const name of PRESENCE) {
        root.classList.toggle(
          `page-transition-enter-${name}`,
          !before.has(name) && after.has(name),
        );
        root.classList.toggle(
          `page-transition-leave-${name}`,
          before.has(name) && !after.has(name),
        );
      }
      // Which way a window goes, as a class: a :has() on <html> would be checked every frame.
      if (was)
        root.classList.add(
          was.cards.length
            ? 'page-transition-window-back'
            : 'page-transition-window-in',
        );
      // No row there to close into (a folded part of the list, a page opened by its address): the
      // cards only fade, not covering the new page until the end.
      if (was?.cards.length && !document.querySelector('[data-recent]'))
        root.classList.add('page-transition-window-lone');
    },
  );
  // While the pictures move, the browser gives every click to <html>. The motion gives way at
  // once and the click goes to what stands there on the new page; not the second one of a double
  // click, which was meant for the page before.
  const press = (event: MouseEvent) => {
    if (event.target !== root || event.detail > 1) return;
    transition.skipTransition();
    const under = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>(
        'a, button, summary, input, textarea, select, label',
      );
    under?.focus({ preventScroll: true });
    under?.click();
  };
  let endWindow: (() => void) | undefined;
  let stay: (() => void) | undefined;
  // Skipped when another page change starts first (quick clicks): not an error for the console.
  void transition.ready.then(
    () => {
      window.addEventListener('click', press, true);
      let play: (() => () => void) | undefined;
      if (was) {
        const is = windowLooks(kind!, '[data-recent]');
        const opens = !was.cards.length;
        const row = opens ? was.row : is.row;
        if (row) play = windowMotion(row, opens ? is.cards : was.cards, opens);
      }
      restInPlace();
      endWindow = play?.();
      // Whatever the change, its pictures go with the page when it is scrolled meanwhile.
      stay = goWithPage();
    },
    () => undefined,
  );
  void transition.finished
    .catch(() => undefined)
    .finally(() => {
      window.removeEventListener('click', press, true);
      stay?.();
      endWindow?.();
      running -= 1;
      if (running) return;
      const solid = headerFace();
      root.classList.remove(
        'page-transition',
        'page-transition-step',
        'page-transition-fade',
        'page-transition-fold',
        'page-transition-auth',
        'page-transition-task',
        'page-transition-room',
        'page-transition-review',
        'page-transition-unfold',
        'page-transition-ways',
        'page-transition-dusk',
        'page-transition-dissolve',
        'page-transition-to-light',
        'page-transition-same-header',
        'page-transition-whole-header',
        'page-transition-window',
        'page-transition-window-in',
        'page-transition-window-back',
        'page-transition-window-lone',
        'page-transition-same-frame',
        ...LABELS.map((name) => `page-transition-same-${name}`),
        ...PAIRS.map((name) => `page-transition-pair-${name}`),
        ...PRESENCE.flatMap((name) => [
          `page-transition-enter-${name}`,
          `page-transition-leave-${name}`,
        ]),
      );
      clearHeader(solid);
    });
}

const siteHeader = () =>
  document.querySelector<HTMLElement>('.site-header--sticky:not([hidden])');

function headerFace() {
  const header = siteHeader();
  return header && window.scrollY > 0
    ? getComputedStyle(header).backgroundColor
    : undefined;
}

/**
 * Through a page change the header is solid (styles.css); at rest what is scrolled under it shows
 * a little. On a page scrolled meanwhile it clears softly, not in one frame.
 */
function clearHeader(solid: string | undefined) {
  if (!solid) return;
  siteHeader()?.animate?.([{ backgroundColor: solid, offset: 0 }], {
    duration: 220,
    easing: 'ease-out',
  });
}

/** A particular sort of page change (useTransitionNavigate). */
export type TransitionKind =
  | 'page-transition-fade'
  | 'page-transition-auth'
  | 'page-transition-task'
  | 'page-transition-room'
  | 'page-transition-review'
  | 'page-transition-unfold'
  | 'page-transition-ways'
  | 'page-transition-dusk'
  | 'page-transition-dissolve';

/**
 * The pages with the site's header, and the same in it: not the sign-in screens, which only have the way
 * home, nor the editor, whose top takes the header's place.
 */
const hasSiteHeader = (path: string) =>
  !/^\/(?:login|register|logout|verify-email|reset-password|profile\/(?!account$|privacy$|tasks))/i.test(
    path,
  ) && !/^\/lobbies\/\d+\/./.test(path);

/** The home page is light where the others are dark: to it and from it the whole picture dissolves. */
const throughHome = (from: string | undefined, to: string) =>
  from !== to && (from === '/' || to === '/');

/** The screens before one is signed in: a white panel in the dark, with no header. */
const isSignIn = (path: string) =>
  /^\/(?:login|register|reset-password|verify-email)(?:\/|$)/i.test(path);

/** Where a link leads after all: with nobody signed in the lobby section and the profile ask to sign in first. */
const landsOn = (path: string) =>
  /^\/(?:lobbies|profile)(?:\/|$)/.test(path) &&
  session.getSnapshot().status === 'anonymous'
    ? '/login'
    : path;

/** Whether a link brings someone to the screens for signing in, whatever it says it opens. */
export const leadsToSignIn = (path: string) =>
  isSignIn(landsOn(path)) && !isSignIn(window.location.pathname);

/**
 * What one comes to and leaves as a whole, by any link: the profile, the lobby section's three pages (a lobby
 * itself opens out of its row in the list), the guides, the two documents, and „Kontakt”. Within one of these its
 * own switch changes the page.
 */
const sectionOf = (path: string) =>
  inProfile(path)
    ? 'profile'
    : isLobbyCategory(path)
      ? 'lobbies'
      : isGuide(path)
        ? 'guides'
        : /^\/(?:regulamin|polityka-prywatnosci)\/?$/.test(path)
          ? 'documents'
          : /^\/kontakt\/?$/.test(path)
            ? 'contact'
            : undefined;
export const betweenSections = (to: string, from = window.location.pathname) =>
  sectionOf(from) !== sectionOf(to);

/** The profile: its four categories and a task's wizard (its operations' screens have no header to click in). */
const inProfile = (path: string) => /^\/profile(?:\/|$)/.test(path);

/** The longest the dark waits for „Moje lobby” to have its list (ms). */
const listMs = 260;

const panelBusy = '.profile-panel-body [aria-busy="true"]:not(button)';

/** What a new page must not have (`busy`) or must have (`wanted`) before it is pictured. */
const readiness: Partial<
  Record<TransitionKind, { busy?: string; wanted?: string }>
> = {
  'page-transition-task': { busy: panelBusy },
  'page-transition-room': { busy: panelBusy },
  'page-transition-review': {
    wanted: '.workspace-ide-layout, .outcome-row[data-recent]',
  },
};

/**
 * A plain click on a link (no modifier key, the main button, the same tab): the page may handle
 * it. Any other click does what the browser does with a link, e.g. open a new tab.
 */
export function isPlainClick(
  event: Pick<
    MouseEvent,
    | 'defaultPrevented'
    | 'button'
    | 'metaKey'
    | 'ctrlKey'
    | 'shiftKey'
    | 'altKey'
  >,
  target?: string,
) {
  return !(
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (target && target !== '_self')
  );
}

/**
 * navigate() that turns the old page into the new one (View Transitions). The header stays in
 * place, the CodeLobby name glides to where the new page has it, and the content cross-fades.
 * Elsewhere, or with reduced motion, it is a plain navigation. A number goes back (or forward) in
 * the history, like navigate(-1). `kind` marks another sort of change on <html> while it runs:
 * 'page-transition-fade' cross-fades the whole picture at once, nothing moving (the sign-out screen,
 * see styles.css). 'page-transition-auth' goes between two sign-in screens: their white panel stays
 * and takes the other's height, what is on both stands, the rest changes in place (styles.css).
 * 'page-transition-task' turns „Moje zadania” into a task's wizard and back,
 * the white panel becomes the other page's (profile.css); the new page is pictured once its content
 * has come (nothing in the panel marked busy), so the panel goes to its real size.
 * 'page-transition-room' opens a row of „Moje lobby” into that lobby, 'page-transition-review' a row
 * of a lobby's results into that solution, and each closes back into its row (lobby-showcase.css).
 * 'page-transition-unfold' lets the home page go out softly into the dark (throughDark) before the lobby
 * section, which comes in by itself as ever, its panel unfolding, only at a livelier pace.
 * 'page-transition-ways' opens the base the home page's last buttons stand on into the lobby
 * section's panel; 'page-transition-dusk' lets the evening fall over that page on the way to signing
 * in, which has no such panel (home.css).
 * 'page-transition-dissolve' lets the old page go out into the dark as one whole, its header with it, and the
 * new one come out of it with its own entrance (styles.css): the header's links, and any other way to
 * the home page or from it that has no kind of its own.
 */
export function useTransitionNavigate() {
  const navigate = useNavigate();
  return (
    to: To | number,
    options?: NavigateOptions,
    kind?: TransitionKind,
  ) => {
    // A click still waiting (useOpenWhenReady) has lost to this one.
    opening++;
    const go = () =>
      void (typeof to === 'number' ? navigate(to) : navigate(to, options));
    if (!canAnimate() && !canGoDark()) {
      go();
      return;
    }
    const previousKey = renderedKey;
    const path =
      typeof to === 'string'
        ? to.replace(/[?#].*$/, '')
        : typeof to === 'number'
          ? undefined
          : to.pathname;
    const lands = path === undefined ? undefined : landsOn(path);
    const from = window.location.pathname;
    const sort =
      kind ??
      (path !== undefined && throughHome(from, path)
        ? 'page-transition-dissolve'
        : undefined);
    const folds = document.documentElement.classList.contains(
      'page-transition-fold',
    );
    if (
      canGoDark() &&
      (folds ||
        path === LOGOUT_PATH ||
        // „Zmień e-mail”, „Ustaw hasło” and the like: the same white panel on its own dark screen.
        (path !== undefined && profileOperationPattern.test(path)) ||
        sort === 'page-transition-unfold' ||
        // The evening over the home page and its base that opens (home.css) are made of pictures.
        ((sort === 'page-transition-dissolve' || !canAnimate()) &&
          path !== undefined &&
          throughHome(from, path)) ||
        ((kind === undefined || kind === 'page-transition-dissolve') &&
          path !== undefined &&
          betweenSections(path)) ||
        // The header's links within the profile and the lobby section.
        (kind === 'page-transition-dissolve' &&
          path !== undefined &&
          // Those, and the way on once signed in.
          (sectionOf(from) !== undefined || isSignIn(from))) ||
        // To signing in, by any link but the home page's own ones, over which an evening falls.
        (path !== undefined &&
          leadsToSignIn(path) &&
          (kind === undefined || kind === 'page-transition-dissolve')))
    ) {
      void throughDark(
        async () => {
          go();
          // The list is on its way since its link was pointed at (SiteShell): a moment more in the dark, and the
          // panel unfolds with it, not empty first and growing under the eyes.
          await whenReady(
            previousKey,
            sort,
            lands === '/lobbies'
              ? { without: '.lobby-index-pending', ms: listMs }
              : undefined,
          );
        },
        // On the home page only its sections are dark.
        path === '/'
          ? !!(options?.state as { section?: string } | undefined)?.section
          : // A screen left with its panel folding has no header to stand.
            !folds &&
              lands !== undefined &&
              hasSiteHeader(lands) &&
              hasSiteHeader(from),
        sort,
      );
      return;
    }
    if (!canAnimate()) {
      go();
      return;
    }
    animateChange(
      async () => {
        go();
        await whenReady(previousKey, sort);
      },
      sort,
      path !== undefined &&
        hasSiteHeader(window.location.pathname) &&
        hasSiteHeader(path),
    );
  };
}

/**
 * The browser's back and forward between the home page and another dissolve too. The router hears of
 * them only once the old page's picture is taken: asked for before the router's own listener is
 * there (main.tsx), this one holds the event back and sends it on. Not where the browser has already
 * shown the change itself (a swipe), nor while another change runs.
 */
export function dissolveHistory() {
  let passedOn = false;
  window.addEventListener(
    'popstate',
    (event) => {
      if (
        passedOn ||
        running ||
        !(canAnimate() || canGoDark()) ||
        (event as { hasUAVisualTransition?: boolean }).hasUAVisualTransition ||
        !throughHome(renderedPath, window.location.pathname)
      )
        return;
      event.stopImmediatePropagation();
      const previousKey = renderedKey;
      const change = async () => {
        passedOn = true;
        window.dispatchEvent(
          new PopStateEvent('popstate', { state: window.history.state }),
        );
        passedOn = false;
        await whenReady(previousKey);
      };
      const { pathname } = window.location;
      if (canGoDark())
        void throughDark(change, pathname !== '/' && hasSiteHeader(pathname));
      else animateChange(change, 'page-transition-dissolve');
    },
    true,
  );
}

/** How long a click waits, on the page it was made on, for what the next page needs. */
const AHEAD_TIMEOUT_MS = 3000;
/** The last click that waits: a later one takes its place. */
let opening = 0;

/**
 * useTransitionNavigate for a page whose data is fetched ahead: a click waits for it here, on the
 * page still in use, not on an empty one. What was clicked (`origin`, or the row it stands for,
 * [data-opens]) is marked data-opening meanwhile: it answers at once and shows where the page
 * change comes from. After a few seconds, or a failure, the next page opens as it is, with its
 * own loading or error.
 */
export function useOpenWhenReady() {
  const open = useTransitionNavigate();
  const navigate = useNavigate();
  return async (
    origin: Element,
    ahead: () => Promise<unknown>,
    to: To,
    options?: NavigateOptions,
    kind?: TransitionKind,
    /** A plain page change (TransitionLink): the new page enters by itself. */
    simply = false,
  ) => {
    const turn = ++opening;
    const from = renderedKey;
    for (const other of document.querySelectorAll('[data-opening]'))
      other.removeAttribute('data-opening');
    const part = origin.closest('[data-opens]') ?? origin;
    part.setAttribute('data-opening', String(turn));
    const { key } = (window.history.state ?? {}) as { key?: string };
    const ready = await Promise.race([
      ahead().then(
        () => true,
        () => false,
      ),
      new Promise<false>((resolve) =>
        setTimeout(() => resolve(false), AHEAD_TIMEOUT_MS),
      ),
    ]);
    // Something else was clicked meanwhile (the history knows before the next page is there).
    if (
      turn !== opening ||
      renderedKey !== from ||
      window.history.state?.key !== key
    ) {
      if (part.getAttribute('data-opening') === String(turn))
        part.removeAttribute('data-opening');
      return;
    }
    if (ready && !simply) open(to, options, kind);
    else void navigate(to, options);
  };
}

/**
 * A change of step within one sign-in screen (the reset form, then "Sprawdź skrzynkę", and back):
 * the same picture change as between pages, the content fading as one piece while its height
 * glides. `update` sets the state of the next step; it is rendered at once (flushSync). Without
 * View Transitions, or with reduced motion, the state simply changes.
 */
export function transitionStep(update: () => void) {
  if (!canAnimate()) {
    update();
    return;
  }
  animateChange(() => flushSync(update), 'page-transition-step');
}
