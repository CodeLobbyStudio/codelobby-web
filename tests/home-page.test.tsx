import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from '../src/app/pages/HomePage';
import { Night } from '../src/app/pages/home/Night';
import { RouteEffects } from '../src/app/RouteEffects';
import { RequireSession } from '../src/app/layouts/AccountLayout';
import {
  noteRenderedLocation,
  transitionStep,
} from '../src/app/pageTransition';
import { films } from '../src/app/pages/home/films';
import { engineReport, libraryKnown } from '../src/app/pages/home/engineReport';
import { library } from '../src/app/pages/home/library';
import { firstReport } from '../src/app/pages/home/firstReport';
import { HowToFilms } from '../src/app/pages/home/HowToFilms';
import { useOneByOne, whenCalm } from '../src/app/pages/home/motion';
import { beatsOf, lengthOf } from '../src/app/pages/home/tryBeats';
import { changesTo } from '../src/app/pages/home/tryChanges';
import { EngineView, type Engine } from '../src/app/pages/home/EngineView';
import { TryEditor } from '../src/app/pages/home/TryEditor';
import { SpeedGuess } from '../src/app/pages/home/SpeedGuess';
import { Stroke } from '../src/app/pages/home/Stroke';
import { middleTime, speedPairs } from '../src/app/pages/home/speedPairs';
import { popupsOnPage, setShowing } from '../src/app/pages/home/tryMoves';
import { tryCodeFor, tryScripts } from '../src/app/pages/home/tryScripts';
import { TwoDays } from '../src/app/pages/home/TwoDays';
import { edgeOf } from '../src/app/pages/home/useSplit';
import { classmates, comes } from '../src/app/pages/home/classmates';
import { session } from '../src/features/auth/session';
import { complete } from '../src/features/workspace/java/complete';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the entrance of the home page', () => {
  it('leaves nothing over the page once the night is off', () => {
    const { container } = render(<Night />);
    // jsdom has no AnimationEvent, so React listens there for the prefixed name.
    fireEvent(
      container.querySelector('.home-night i')!,
      new Event('webkitAnimationEnd', { bubbles: true }),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('clears what is left of the night for whoever scrolls at once', () => {
    const listeners: (() => void)[] = [];
    const animate = vi.fn(() => ({
      addEventListener: (_: string, listener: () => void) =>
        listeners.push(listener),
      cancel: () => {},
    }));
    Object.assign(Element.prototype, { animate });
    const scrollTo = (top: number) => {
      Object.defineProperty(window, 'scrollY', {
        value: top,
        configurable: true,
      });
      fireEvent.scroll(window);
    };
    try {
      const { container } = render(<Night />);
      // The page is only put at its top.
      scrollTo(0);
      expect(animate).not.toHaveBeenCalled();
      scrollTo(120);
      scrollTo(240);
      expect(animate).toHaveBeenCalledTimes(1);
      act(() => listeners.forEach((listener) => listener()));
      expect(container).toBeEmptyDOMElement();
    } finally {
      scrollTo(0);
      Reflect.deleteProperty(Element.prototype, 'animate');
    }
  });

  it('shows the hero and the first film frame without replaying the night on reload', async () => {
    vi.stubGlobal('performance', {
      now: window.performance.now.bind(window.performance),
      getEntriesByType: () => [{ type: 'reload' }],
    });
    const { container } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(container.querySelector('.home-night')).not.toBeInTheDocument();
    expect(container.querySelector('.film-scene')).toBeInTheDocument();
    expect(container.querySelector('#edytor')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(container.querySelector('#edytor')).toBeInTheDocument(),
    );
  });

  it('takes the night off sooner on the way from another page, and not at all to a section', () => {
    const enters = (state?: { section: string }) => {
      const { container, unmount } = render(
        <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
          <HomePage />
        </MemoryRouter>,
      );
      const night = container.querySelector('.home-night');
      if (night) expect(night.parentElement).toHaveClass('home-opening');
      const found = night
        ? night.hasAttribute('data-quick')
          ? 'quick'
          : 'long'
        : 'none';
      unmount();
      return found;
    };
    expect(enters()).toBe('long');
    noteRenderedLocation('another page');
    expect(enters()).toBe('quick');
    expect(enters({ section: 'edytor' })).toBe('none');
  });
});

describe('the lower parts of the home page', () => {
  const page = () =>
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
  const parts = () =>
    ['edytor', 'ranking', 'dwa-dni'].filter((id) =>
      document.getElementById(id),
    );

  const film = () => document.querySelector('.film-scene');

  it('come after the first picture on the way from another page, the film with it', async () => {
    noteRenderedLocation('another page');
    page();
    expect(film()).toBeInTheDocument();
    expect(parts()).toHaveLength(0);
    await waitFor(() => expect(parts()).toHaveLength(3));
  });

  it('are there at once when nothing covers their coming', () => {
    noteRenderedLocation('another page');
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    page();
    expect(film()).toBeInTheDocument();
    expect(parts()).toHaveLength(3);
  });

  it('are there at once on a screen so tall that they are seen', () => {
    noteRenderedLocation('another page');
    vi.stubGlobal('innerHeight', 1920);
    page();
    expect(parts()).toHaveLength(3);
  });

  it('are there at once for one who picks a section before they come', () => {
    noteRenderedLocation('another page');
    render(
      <MemoryRouter>
        <HomePage />
        <Link to="/" state={{ section: 'ranking' }}>
          Do rankingu
        </Link>
      </MemoryRouter>,
    );
    expect(parts()).toHaveLength(0);
    fireEvent.click(screen.getByRole('link', { name: 'Do rankingu' }));
    expect(parts()).toHaveLength(3);
  });

  it('come one by one after the first picture when the site opens', async () => {
    const { rerender } = render(<Parts />);
    expect(screen.getByText('0 z 3')).toBeInTheDocument();
    expect(await screen.findByText('3 z 3')).toBeInTheDocument();
    rerender(<Parts />);
    expect(screen.getByText('3 z 3')).toBeInTheDocument();
  });

  it('do not come while one page turns into another', async () => {
    const page = document.documentElement.classList;
    page.add('page-transition');
    render(<Parts />);
    await new Promise((go) => setTimeout(go, 80));
    expect(screen.getByText('0 z 3')).toBeInTheDocument();
    page.remove('page-transition');
    expect(await screen.findByText('3 z 3')).toBeInTheDocument();
  });

  it('are all made in a tab that is not looked at, where no pictures come', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    render(<Parts />);
    expect(screen.getByText('0 z 3')).toBeInTheDocument();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByText('3 z 3')).toBeInTheDocument();
    cleanup();
    render(<Parts />);
    expect(screen.getByText('3 z 3')).toBeInTheDocument();
    hidden.mockRestore();
  });
});

function Parts() {
  return <p>{useOneByOne(3, 0)} z 3</p>;
}

describe('the show in the editor', () => {
  it('leaves the wheel to the page, and gives it back to the editor after itself', () => {
    const updateOptions = vi.fn();
    const view = { updateOptions } as unknown as Parameters<
      typeof setShowing
    >[0];
    setShowing(view, true);
    setShowing(view, false);
    expect(updateOptions.mock.calls.map(([to]) => to.scrollbar)).toEqual([
      { handleMouseWheel: false },
      { handleMouseWheel: true },
    ]);
  });
});

describe('the pull of a brush before the ranking', () => {
  const brush = () => document.querySelector('.home-stroke');
  const watched = (still: boolean) => {
    let see = () => {};
    vi.stubGlobal('matchMedia', () => ({ matches: still }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(notify: IntersectionObserverCallback) {
          see = () =>
            notify(
              [{ isIntersecting: true } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<Stroke />);
    return () => act(() => see());
  };

  it('is painted once the page comes to it', () => {
    const see = watched(false);
    expect(brush()).toHaveAttribute('data-waits');
    see();
    expect(brush()).not.toHaveAttribute('data-waits');
  });

  it('is simply there with reduced motion', () => {
    watched(true);
    expect(brush()).not.toHaveAttribute('data-waits');
  });
});

it('stands on the code with its tests passed when motion is reduced', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { container } = render(<HowToFilms />);
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(
    'Kodowanie',
  );
  expect(container.querySelector('[aria-current="step"]')).toHaveTextContent(
    'Uruchom testy',
  );
});

describe('the films on the home page', () => {
  const lengthOf = (film: number) =>
    films[film]!.steps.reduce((sum, { ms }) => sum + ms, 0);
  const open = () => screen.getByRole('tab', { selected: true }).textContent;
  const part = () =>
    // One-letter words are bound to the next one there.
    document
      .querySelector('[aria-current="step"]')
      ?.textContent.replaceAll(' ', ' ');
  // A step sets the next one's timer only once it is drawn: in strides no longer than the
  // steps are exact (all are tens of milliseconds), so that none begins late.
  const play = (ms: number) => {
    for (let left = ms; left > 0; left -= 10)
      act(() => vi.advanceTimersByTime(Math.min(10, left)));
  };

  let seen: (onScreen: boolean) => void;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(notify: IntersectionObserverCallback) {
          seen = (isIntersecting) =>
            act(() =>
              notify(
                [{ isIntersecting } as IntersectionObserverEntry],
                this as unknown as IntersectionObserver,
              ),
            );
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<HowToFilms />);
    // Whoever moves the page starts them.
    pageAt(120);
    pageAt(0);
  });

  const pageAt = (top: number) => {
    Object.defineProperty(window, 'scrollY', {
      value: top,
      configurable: true,
    });
    fireEvent.scroll(window);
  };

  it('are not started by the page put at its top as it comes in', () => {
    cleanup();
    render(<HowToFilms />);
    pageAt(0);
    seen(true);
    play(films[0]!.steps[0]!.ms + 100);
    expect(document.querySelector('[data-step="1"]')).toBeNull();
    const before = document.body.innerHTML;
    play(500);
    expect(document.body.innerHTML).toBe(before);
  });

  it('wait until the heading can have been read, if the page is not moved', () => {
    cleanup();
    render(<HowToFilms />);
    seen(true);
    play(films[0]!.steps[0]!.ms + 100);
    const written = document.querySelector('.film-scene')!.innerHTML;
    play(1500);
    expect(document.querySelector('.film-scene')!.innerHTML).toBe(written);
    play(lengthOf(0) + 1500);
    expect(open()).toBe('Wyniki');
  });

  it('play one after another and round again, only on screen', () => {
    play(5000);
    // The code comes first: it is what the first screen of the page shows.
    expect(part()).toBe('1Pisz z podpowiedziami');
    seen(true);
    play(lengthOf(0) + 300);
    expect(open()).toBe('Wyniki');
    seen(false);
    play(30000);
    expect(open()).toBe('Wyniki');
    seen(true);
    play(lengthOf(1) + lengthOf(2));
    expect(open()).toBe('Dołączanie');
    // After the last one the first begins again.
    play(lengthOf(3));
    expect(open()).toBe('Kodowanie');
    expect(part()).toBe('1Pisz z podpowiedziami');
  });

  it('can be stopped, and go on from wherever one is opened by hand', () => {
    seen(true);
    fireEvent.click(screen.getByRole('button', { name: 'Zatrzymaj animacje' }));
    play(30000);
    expect(open()).toBe('Kodowanie');

    fireEvent.click(screen.getByRole('tab', { name: 'Nowe lobby' }));
    play(lengthOf(2) - 300);
    expect(open()).toBe('Nowe lobby');
    expect(part()).toBe('3Wyślij grupie kod albo link');
    play(600);
    expect(open()).toBe('Dołączanie');
  });

  it('stop and go on by a click on the picture too, and say so to the page', () => {
    seen(true);
    const picture = document.querySelector('.film-stage')!;
    expect(picture).not.toHaveAttribute('data-paused');
    fireEvent.click(picture);
    expect(picture).toHaveAttribute('data-paused');
    play(30000);
    expect(open()).toBe('Kodowanie');
    fireEvent.click(picture);
    expect(picture).not.toHaveAttribute('data-paused');
    play(lengthOf(0) + 100);
    expect(open()).toBe('Wyniki');
  });

  it('take up a stopped step where it was, not from its beginning', () => {
    seen(true);
    const first = films[0]!.steps[0]!.ms;
    play(first - 200);
    fireEvent.click(screen.getByRole('button', { name: 'Zatrzymaj animacje' }));
    play(5000);
    fireEvent.click(screen.getByRole('button', { name: 'Odtwarzaj dalej' }));
    // Two steps on: the rest of the first one and the whole second.
    play(200 + films[0]!.steps[1]!.ms + 100);
    play(lengthOf(0) - first - films[0]!.steps[1]!.ms - 300);
    expect(open()).toBe('Kodowanie');
    play(400);
    expect(open()).toBe('Wyniki');
  });

  it('light the handing in only as the pointer goes to it', () => {
    const submit = () =>
      [...document.querySelectorAll('[data-point="submit"]')].at(-1);
    seen(true);
    expect(submit()).toHaveAttribute('data-quiet');
    fireEvent.click(screen.getByRole('button', { name: /Oddaj rozwiązanie/ }));
    expect(submit()).toHaveAttribute('data-quiet');
    play(films[0]!.steps[8]!.ms + 50);
    expect(submit()).not.toHaveAttribute('data-quiet');
  });

  it('open at any of their parts and change with the arrow keys', () => {
    fireEvent.click(screen.getByRole('button', { name: /Oddaj rozwiązanie/ }));
    expect(part()).toBe('3Oddaj rozwiązanie');
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), {
      key: 'ArrowLeft',
    });
    expect(open()).toBe('Dołączanie');
    expect(screen.getByRole('tab', { selected: true })).toHaveFocus();
  });

  it('tick off the parts behind the one being shown', () => {
    const ticked = () =>
      screen
        .getAllByRole('button')
        .filter((button) => 'done' in button.dataset)
        .map((button) => button.textContent);

    fireEvent.click(screen.getByRole('tab', { name: 'Kodowanie' }));
    expect(ticked()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: /Oddaj rozwiązanie/ }));
    expect(ticked()).toHaveLength(2);
  });
});

// The editor itself needs a real browser: here only what it is told to do, and when.
const live = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));
vi.mock('../src/features/workspace/editorCode', () => ({
  editorCode: () => Promise.resolve(),
}));
vi.mock('../src/features/workspace/editorParts', () => ({ editorParts: [] }));
vi.mock('../src/app/pages/home/TryEditorLive', () => ({
  default: (props: Record<string, unknown>) => {
    live.props = props;
    return null;
  },
}));

describe('the editor on the home page', () => {
  const told = () =>
    live.props as {
      take: { index: number; count: number; asked?: boolean };
      runs: boolean;
      own?: number;
      onBegin: () => void;
      onEnd: () => void;
      onTaken: () => void;
      onReport: (engine: Engine) => void;
    };
  const dot = (name: string) => screen.getByRole('button', { name });
  let inSight: (share: number) => void;

  const open = async (still = false) => {
    const watching: ((share: number) => void)[] = [];
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: still && query.includes('reduced-motion'),
    }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(notify: IntersectionObserverCallback) {
          watching.push((intersectionRatio) =>
            notify(
              [
                {
                  isIntersecting: intersectionRatio > 0,
                  intersectionRatio,
                } as IntersectionObserverEntry,
              ],
              this as unknown as IntersectionObserver,
            ),
          );
        }
        observe() {}
        disconnect() {}
      },
    );
    live.props = {};
    render(<TryEditor />);
    // The window's own observer brings the editor, the one of the code starts it.
    act(() => watching[0]!(1));
    await vi.waitFor(() => expect(live.props).toHaveProperty('take'), 4000);
    inSight = (share) => act(() => watching[1]!(share));
  };

  it('shows by itself, one thing after another and round again, only in sight', async () => {
    await open();
    expect(told()).toMatchObject({ take: { index: 0 }, runs: false });
    inSight(1);
    expect(told().runs).toBe(true);
    expect(screen.queryByText(tryScripts[0]!.words)).toBeNull();
    act(() => told().onBegin());
    expect(screen.getByText(tryScripts[0]!.words)).toBeInTheDocument();
    for (const index of [1, 2, 3, 0]) {
      act(() => told().onEnd());
      expect(told()).toMatchObject({ take: { index }, runs: true });
      expect(dot(tryScripts[index]!.title)).toHaveAttribute('aria-current');
      expect(screen.getByText(tryScripts[index]!.words)).toBeInTheDocument();
    }
    inSight(0);
    expect(told().runs).toBe(false);
  });

  it('shows whole rows only: of more variables than fit, the latest', () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((name) => ({
      name,
      type: 'int',
    }));
    const { rerender } = render(
      <EngineView report={{ ...firstReport, names }} />,
    );
    const rows = () =>
      [...document.querySelectorAll('.home-engine-names dt')].map(
        ({ textContent }) => textContent,
      );
    expect(rows()).toEqual(['wcześniejsze', 'd', 'e', 'f', 'g', 'h']);
    expect(screen.getByText('3')).toBeInTheDocument();
    rerender(
      <EngineView report={{ ...firstReport, names: names.slice(0, 6) }} />,
    );
    expect(rows()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('says that it is writing in place of a verdict on half a line', async () => {
    await open();
    const engine = within(
      screen.getByRole('complementary', { name: 'Co widzi silnik edytora' }),
    );
    const report = { ...firstReport, errors: 2 };
    expect(engine.getByText('bez błędów')).toBeInTheDocument();
    act(() => told().onReport({ report: { ...report, writing: 'show' } }));
    expect(engine.getByText('piszę…')).toBeInTheDocument();
    expect(engine.queryByText('2 błędy')).toBeNull();
    act(() => told().onReport({ report: { ...report, writing: 'visitor' } }));
    expect(engine.getByText('piszesz…')).toBeInTheDocument();
    act(() => told().onReport({ report }));
    expect(engine.getByText('2 błędy')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /^Edytor z\swłasnym silnikiem Javy$/,
      }),
    ).toBeInTheDocument();
  });

  it('starts once most of the code is seen, and a moved page does not stop it', async () => {
    await open();
    inSight(0.4);
    expect(told().runs).toBe(false);
    inSight(0.7);
    expect(told().runs).toBe(true);
    fireEvent.scroll(window);
    inSight(0.4);
    expect(told().runs).toBe(true);
    inSight(0.2);
    expect(told().runs).toBe(false);
  });

  it('answers a click at once, wherever the page stands, and can be stopped', async () => {
    await open();
    fireEvent.click(dot('Łapie błędy'));
    expect(told()).toMatchObject({
      take: { index: 2, asked: true },
      runs: true,
    });
    fireEvent.click(dot('Zatrzymaj pokaz'));
    expect(told().runs).toBe(false);
    fireEvent.click(dot('Pokazuj dalej'));
    expect(told()).toMatchObject({ take: { index: 2 }, runs: true });
  });

  it('gives way to the visitor, until asked to show again', async () => {
    await open();
    inSight(1);
    act(() => told().onTaken());
    expect(told()).toMatchObject({ runs: false, own: 0 });
    expect(screen.getByText('Teraz piszesz Ty')).toBeInTheDocument();
    fireEvent.click(dot('Napisz coś'));
    expect(told().own).toBe(1);
    const { count } = told().take;
    fireEvent.click(dot('Pokazuj dalej'));
    expect(told()).toMatchObject({ runs: true, own: undefined });
    expect(told().take.count).toBe(count + 1);
  });

  it('with reduced motion shows only what is asked for, and stops after it', async () => {
    await open(true);
    inSight(1);
    expect(told().runs).toBe(false);
    fireEvent.click(dot('Pisze za Ciebie'));
    expect(told()).toMatchObject({ take: { index: 1 }, runs: true });
    act(() => told().onEnd());
    expect(told()).toMatchObject({ take: { index: 1 }, runs: false });
  });

  it('never stands still for long, and answers a click at once', () => {
    const time = (beats: readonly { ms: number }[]) =>
      beats.reduce((sum, { ms }) => sum + ms, 0);
    for (const script of tryScripts) {
      const beats = beatsOf(script, true);
      const starts = beats.findIndex(({ does }) => does === 'type');
      expect(beats.slice(0, starts).map(({ does }) => does)).toEqual([
        'clear',
        'wipe',
        'ready',
      ]);
      expect(time(beats.slice(0, starts))).toBeLessThan(250);
      const last = beats.at(-1)!;
      for (const beat of beatsOf(script))
        expect(beat.ms).toBeLessThanOrEqual(beat === last ? 2000 : 1900);
      // Long enough to read the sentence, which is there from the first moment.
      expect(lengthOf(script)).toBeGreaterThan(script.words.length * 50);
    }
    const round = tryScripts.reduce((sum, one) => sum + lengthOf(one), 0);
    expect(round).toBeLessThan(20000);
  });
});

describe.each([
  ['on a computer', false],
  ['on a phone', true],
] as const)('the code written on the home page, %s', (_, narrow) => {
  const shown = tryCodeFor(narrow);
  const made = narrow ? 'top' : 'ranking';

  it('has no line longer than the screen', () => {
    const ended = shown.tryScripts.map((one) => one.code).join('\n');
    const longest = Math.max(
      ...ended
        .replaceAll('|', '')
        .split('\n')
        .map((line) => line.length),
    );
    expect(longest).toBeLessThanOrEqual(narrow ? 45 : 81);
  });

  describe('going from one code to the next', () => {
    const [first, loop, error, hints] = shown.tryScripts.map(({ code }) =>
      code.replace('|', ''),
    );
    const taken = (old: string, code: string) =>
      changesTo(old, code).map(({ from, to, text }) => [
        old.slice(from, to),
        text,
      ]);
    const apply = (old: string, code: string) =>
      changesTo(old, code).reduceRight(
        (sum, { from, to, text }) => sum.slice(0, from) + text + sum.slice(to),
        old,
      );

    it('only makes room for a new line, or changes nothing at all', () => {
      const written = `List<String> ${made} = new ArrayList<>();`;
      const now = `import java.util.ArrayList;\n${first!.replace(
        '\n        \n',
        `\n        ${written}\n`,
      )}`;
      const [change, ...more] = changesTo(now, loop!);
      expect(more).toEqual([]);
      expect(change!.from).toBe(change!.to);
      expect(change!.text.trim()).toBe('');
      // The fourth part starts from the wrong line the third has written.
      expect(
        error!.replace(
          '{\n            \n',
          `{\n            ${made}.add(run);\n`,
        ),
      ).toBe(hints);
    });

    it('takes back what was written, an import as its whole line', () => {
      const ended = hints!
        .replace('add(run)', 'add(run.player)')
        .replace('return null', `return ${made}`);
      expect(taken(ended, first!)[0]).toEqual([
        'import java.util.ArrayList;\n',
        '',
      ]);
      expect(apply(ended, first!)).toBe(first);
      expect(taken(first!, first!)).toEqual([]);
    });

    it('gets there from whatever the visitor has left', () => {
      for (const left of ['', 'class A {}', hints!.slice(0, 200), `${loop}//`])
        expect(apply(left, error!)).toBe(error);
    });
  });

  describe('the scripts of the editor on the home page', () => {
    const hintsAfter = (code: string, written: string) => {
      const at = code.indexOf('|');
      const source = code.slice(0, at) + written + code.slice(at + 1);
      return complete(source, at + written.length).items;
    };

    it('get from the engine what their descriptions promise', () => {
      const [missing, loop, , hints] = shown.tryScripts;
      const list = (script: typeof hints) =>
        hintsAfter(script!.code, script!.write.replace(/….*/, ''));
      expect(list(missing)[0]).toMatchObject({
        label: 'ArrayList',
        imports: ['java.util.ArrayList'],
      });
      expect(missing!.code).not.toContain('java.util.ArrayList');
      expect(list(loop)[0]!.label).toBe('for');
      // „↓” once: the second one.
      expect(
        list(hints)
          .slice(0, 3)
          .map(({ label }) => label),
      ).toEqual(['ms', 'player', 'task']);
    });
  });

  describe('what the engine sees on the home page', () => {
    const reportAfter = (id: string, written: string) => {
      const { code } = shown.tryScripts.find((script) => script.id === id)!;
      const at = code.indexOf('|');
      return engineReport(
        code.slice(0, at) + written + code.slice(at + 1),
        at + written.length,
      );
    };

    it('is, before the editor is here, what the engine says itself', () => {
      const { ms, ...report } = engineReport(shown.startCode, shown.startAt);
      expect(report).toEqual(firstReport);
      expect(ms).toBeGreaterThan(0);
    });

    it('follows the code: a wrong type is an error, a good one is not', () => {
      const { write } = shown.tryScripts.find(({ id }) => id === 'error')!;
      const wrong = reportAfter('error', write);
      expect(wrong.errors).toBe(1);
      expect(wrong.names).toContainEqual({ name: 'run', type: 'Run' });
      expect(wrong.names).toHaveLength(6);
      expect(reportAfter('hints', '').errors).toBe(1);
      expect(reportAfter('hints', '.player').errors).toBe(0);
    });
  });
});

describe('the library of the engine', () => {
  it('counts the library from the engine itself', () => {
    const { classes, methods } = libraryKnown();
    expect(classes).toBeGreaterThan(600);
    expect(methods).toBeGreaterThan(7000);
    // What the page says without counting.
    expect(library).toEqual({ classes, methods });
  });
});

describe('the popups of the editor on the home page', () => {
  it('go out of sight with their line, and come back with it', () => {
    const layer = document.createElement('div');
    layer.className = 'java-editor-widgets';
    document.body.append(layer);
    let top = 300;
    const view = {
      getDomNode: () => ({ getBoundingClientRect: () => ({ top }) }),
      getPosition: () => ({ lineNumber: 5 }),
      getTopForLineNumber: () => 100,
      getScrollTop: () => 0,
      render: () => {},
    } as unknown as Parameters<typeof popupsOnPage>[0];
    popupsOnPage(view);
    expect(layer).not.toHaveAttribute('data-away');
    // The page has gone on: the line is above the screen.
    top = -400;
    popupsOnPage(view);
    expect(layer).toHaveAttribute('data-away');
    top = 300;
    popupsOnPage(view);
    expect(layer).not.toHaveAttribute('data-away');
    // Under one's own hands they are not touched at all.
    top = -400;
    popupsOnPage(view, false);
    expect(layer).not.toHaveAttribute('data-away');
    layer.remove();
  });
});

describe('the measured pairs on the home page', () => {
  const wins = (index: number) =>
    speedPairs[index]!.rounds.filter(({ left, right }) => left < right).length;

  it('say what their rounds say', () => {
    const [search, sum] = speedPairs;
    const ratio = (pair: typeof search, slow: 'left' | 'right') =>
      Math.round(
        middleTime(pair!, slow) /
          middleTime(pair!, slow === 'left' ? 'right' : 'left'),
      );
    expect(speedPairs.map(({ rounds }) => rounds.length)).toEqual([8, 8]);
    expect(wins(0)).toBe(0);
    expect(ratio(search, 'left')).toBe(93);
    expect(search!.verdict).toContain('93 razy');
    expect(wins(1)).toBe(8);
    expect(ratio(sum, 'right')).toBe(37);
    expect(sum!.verdict).toContain('37 razy');
  });

  it('fit their time axes', () => {
    for (const { rounds, axis } of speedPairs)
      for (const time of rounds.flatMap(({ left, right }) => [left, right])) {
        expect(time).toBeGreaterThan(axis.from);
        expect(time).toBeLessThan(axis.to);
      }
  });
});

describe('the guess on the home page', () => {
  const answer = (name: string) => screen.getByRole('button', { name });
  const answers = (name: string) => screen.getAllByRole('button', { name });
  const play = (ms: number) => {
    for (let left = ms; left > 0; left -= 50)
      act(() => vi.advanceTimersByTime(50));
  };
  const shown = () => document.querySelectorAll('.home-round[data-shown]');
  const score = () => document.querySelector('.home-score')!.textContent;

  it('plays the rounds only after a guess, then offers the other pair', () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <SpeedGuess />
      </MemoryRouter>,
    );
    play(3000);
    expect(shown()).toHaveLength(0);
    expect(score()).toBe('0:0');

    fireEvent.click(answers('Stawiam na to')[0]!);
    play(350);
    expect(shown()).toHaveLength(1);
    expect(screen.queryByText(/razy szybciej/)).toBeNull();
    // The guess stays.
    expect(answer('Będzie remis')).toBeDisabled();
    fireEvent.click(answer('Będzie remis'));
    expect(answer('Twój typ')).toHaveAttribute('aria-pressed', 'true');

    // The last round is seen first, the words about it come a breath later.
    play(3200);
    expect(shown()).toHaveLength(8);
    expect(screen.queryByText(/razy szybciej/)).toBeNull();
    play(1000);
    expect(score()).toBe('0:8');
    expect(
      screen.getByRole('heading', {
        name: 'A jednak nie. Wyszukiwanie binarne, 93 razy szybciej.',
      }),
    ).toBeVisible();
    expect(screen.getByRole('img', { name: /Runda 8:/ })).toBeVisible();

    fireEvent.click(answer('Druga para'));
    play(250);
    expect(document.querySelector('.home-guess-codes')).toHaveFocus();
    expect(shown()).toHaveLength(0);
    fireEvent.click(answers('Stawiam na to')[0]!);
    play(4500);
    expect(score()).toBe('8:0');
    expect(
      screen.getByRole('heading', { name: /^Masz rację\./ }),
    ).toBeVisible();
    fireEvent.click(answer('Jeszcze raz'));
    play(250);
    expect(screen.getByText('Szukanie po kolei')).toBeVisible();
  });
});

describe('a click while the pictures of a page change move', () => {
  it.each([
    ['a link', 'a'],
    ['a button', 'button'],
    ['the head of something folded', 'summary'],
  ])('goes to %s under it', async (_name, tag) => {
    let end = () => {};
    const skipTransition = vi.fn();
    Object.assign(document, {
      startViewTransition: (update: () => unknown) => {
        const updateCallbackDone = Promise.resolve(update());
        return {
          updateCallbackDone,
          ready: updateCallbackDone,
          finished: new Promise<void>((done) => {
            end = done;
          }),
          skipTransition,
        };
      },
    });
    const under = document.createElement(tag);
    const inside = under.appendChild(document.createElement('span'));
    document.body.append(under);
    const clicked = vi.fn();
    under.addEventListener('click', clicked);
    document.elementFromPoint = () => inside;
    transitionStep(() => undefined);
    await act(async () => {});
    fireEvent.click(document.documentElement);
    expect(skipTransition).toHaveBeenCalledOnce();
    expect(clicked).toHaveBeenCalledOnce();

    end();
    under.remove();
    await act(async () => {});
    Reflect.deleteProperty(document, 'elementFromPoint');
    Reflect.deleteProperty(document, 'startViewTransition');
  });
});

describe('the ways out of the home page', () => {
  const changes: string[] = [];
  beforeEach(() => {
    changes.length = 0;
    // The whole page at once, as on the way from another page.
    noteRenderedLocation('another page');
    Object.assign(document, {
      startViewTransition: (update: () => unknown) => {
        changes.push(document.documentElement.className);
        const updateCallbackDone = Promise.resolve(update());
        return {
          updateCallbackDone,
          ready: updateCallbackDone,
          finished: updateCallbackDone,
          skipTransition: () => undefined,
        };
      },
    });
  });
  afterEach(async () => {
    // Nothing of the change stays on the page after it.
    await waitFor(() =>
      expect(document.documentElement.className).not.toContain(
        'page-transition',
      ),
    );
    Reflect.deleteProperty(document, 'startViewTransition');
    vi.restoreAllMocks();
  });

  const signIn = () => {
    const snapshot = { ...session.getSnapshot(), status: 'authenticated' };
    vi.spyOn(session, 'getSnapshot').mockReturnValue(snapshot as never);
  };
  const open = async () => {
    render(
      <MemoryRouter>
        <RouteEffects />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route element={<RequireSession />}>
            <Route path="/lobbies/join" element={<h1>Kod</h1>} />
          </Route>
          <Route path="/login" element={<h1>Logowanie</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    const joins = () => screen.getAllByRole('link', { name: 'Dołącz kodem' });
    // The end of the page comes after its first picture.
    await waitFor(() => expect(joins()).toHaveLength(2));
    const links = joins();
    return { top: links[0]!, last: links[1]! };
  };

  it('at the end open the light base they stand on into the lobby section', async () => {
    signIn();
    const { last } = await open();
    const base = last.closest('[data-opens]')!;
    fireEvent.click(last);
    expect(await screen.findByRole('heading', { name: 'Kod' })).toBeVisible();
    expect(base).toHaveClass('home-ways');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toContain('page-transition-ways');
  });

  it('at the top let the page out, and the lobby section unfold by itself', async () => {
    signIn();
    const { top } = await open();
    expect(top.closest('[data-opens]')).toBeNull();
    fireEvent.click(top);
    // Seen as pressed until the page it leads to is ready.
    expect(top).toHaveAttribute('data-opening');
    expect(await screen.findByRole('heading', { name: 'Kod' })).toBeVisible();
    expect(changes).toHaveLength(1);
    expect(changes[0]).toContain('page-transition-unfold');
    expect(changes[0]).not.toContain('page-transition-ways');
  });

  it.each(['top', 'last'] as const)(
    'let the evening fall on the way to signing in (%s)',
    async (which) => {
      fireEvent.click((await open())[which]);
      expect(
        await screen.findByRole('heading', { name: 'Logowanie' }),
      ).toBeVisible();
      expect(changes).toHaveLength(1);
      expect(changes[0]).toContain('page-transition-dusk');
    },
  );
});

describe('the mail of the grey day', () => {
  const rows = (kind: 'grey' | 'day') =>
    [...document.querySelectorAll(`.home-window[data-kind='${kind}'] li`)].map(
      (row) => row.querySelector('strong')!.firstChild!.textContent,
    );
  const unread = () =>
    parseInt(
      document.querySelector('.home-window-title .home-turn > *')!.textContent!,
    );
  const wait = (ms: number) => {
    for (let left = ms; left > 0; left -= 100)
      act(() => vi.advanceTimersByTime(100));
  };
  let sight: (seen: boolean) => void;
  beforeEach(() => {
    vi.useFakeTimers();
    const watchers = new Set<(seen: boolean) => void>();
    sight = (seen) => act(() => watchers.forEach((tell) => tell(seen)));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(notify: IntersectionObserverCallback) {
          watchers.add((isIntersecting) =>
            notify(
              [{ isIntersecting, intersectionRatio: 1 }] as never,
              this as never,
            ),
          );
        }
        observe() {}
        disconnect() {}
      },
    );
  });

  it('has everyone write all they have, never twice in a row', () => {
    classmates.forEach(({ mails }, person) =>
      expect(comes.filter((who) => who === person)).toHaveLength(
        mails.length - 1,
      ),
    );
    expect(comes.some((who, turn) => who === comes[turn - 1])).toBe(false);
  });

  it('comes one by one while it can be seen, each in its sender’s row', () => {
    render(<TwoDays />);
    expect(rows('grey')).toEqual(rows('day'));
    const start = unread();
    wait(6000);
    expect(unread()).toBe(start);

    // The first at once, the next when it has been read.
    sight(true);
    wait(700);
    expect(unread()).toBe(start + 1);
    expect(screen.getByText('Pies zjadł mi średnik')).toBeInTheDocument();
    wait(2000);
    expect(unread()).toBe(start + 1);
    expect(rows('grey')).toEqual(rows('day'));

    // Behind the other day nobody could read it: it waits.
    const days = document.querySelector<HTMLElement>('.home-days')!;
    const line = days.querySelector<HTMLElement>('.home-days-line')!;
    line.style.translate = '10%';
    wait(6000);
    expect(unread()).toBe(start + 1);

    line.style.translate = '90%';
    wait(2600 * (comes.length + 3));
    expect(unread()).toBe(start + comes.length);
    expect(screen.getByText('Ojej')).toBeInTheDocument();
  });

  it('stands still when motion is reduced', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<TwoDays />);
    const start = unread();
    sight(true);
    wait(9000);
    expect(unread()).toBe(start);
  });
});

describe('the picture of two days', () => {
  it('is drawn aside with the keyboard, to its edges at most', () => {
    render(<TwoDays />);
    const slider = screen.getByRole('slider', { name: /Porównaj zajęcia/ });
    const press = (key: string) => {
      fireEvent.keyDown(slider, { key });
      return slider.getAttribute('aria-valuenow');
    };
    expect(slider).toHaveAttribute('aria-valuenow', '88');
    expect(press('ArrowRight')).toBe('92');
    expect(press('Home')).toBe('0');
    expect(press('ArrowLeft')).toBe('0');
    expect(press('End')).toBe('100');
    expect(
      within(slider.parentElement!).getAllByText(/^(Bez|Z) CodeLobby$/),
    ).toHaveLength(2);
  });

  describe('taken by hand', () => {
    const days = () => document.querySelector<HTMLElement>('.home-days')!;
    const now = () =>
      Number(screen.getByRole('slider').getAttribute('aria-valuenow'));
    const at = (clientX: number, clientY = 300, more = {}) => ({
      clientX,
      clientY,
      pointerId: 1,
      button: 0,
      ...more,
    });
    const touch = { pointerType: 'touch' };
    beforeEach(() => {
      render(
        <TwoDays>
          <button type="button">Utwórz lobby</button>
        </TwoDays>,
      );
      days().getBoundingClientRect = () => new DOMRect(0, 0, 1000, 1400);
      const knob = document.querySelector('[data-knob]')!;
      knob.getBoundingClientRect = () => new DOMRect(480, 280, 40, 40);
    });

    it('comes to the mouse wherever it is pressed and stays with it', () => {
      fireEvent.pointerDown(days(), at(800));
      expect(now()).toBe(80);
      fireEvent.pointerMove(days(), at(250));
      expect(now()).toBe(25);
      fireEvent.pointerUp(days(), at(250));
      fireEvent.pointerMove(days(), at(900));
      expect(now()).toBe(25);
    });

    it('does not jump when the handle is taken off its middle', () => {
      const knob = document.querySelector('[data-knob]')!;
      fireEvent.pointerDown(knob, at(515));
      expect(now()).toBe(50);
      fireEvent.pointerMove(days(), at(615));
      expect(now()).toBe(60);
    });

    it('leaves a finger that scrolls the page alone', () => {
      fireEvent.pointerDown(days(), at(800, 600, touch));
      expect(now()).toBe(88);
      fireEvent.pointerMove(days(), at(808, 560, touch));
      fireEvent.pointerCancel(days(), at(808, 560, touch));
      expect(now()).toBe(88);
      fireEvent.pointerDown(days(), at(800, 600, touch));
      fireEvent.pointerUp(days(), at(803, 420, touch));
      expect(now()).toBe(88);
    });

    it('goes with a finger once it moves sideways, and comes to a tap', () => {
      fireEvent.pointerDown(days(), at(800, 600, touch));
      fireEvent.pointerMove(days(), at(780, 604, touch));
      expect(now()).toBe(78);
      // Taking the finger over from the part it touched is told by that part.
      fireEvent.lostPointerCapture(
        document.querySelector('.home-window')!,
        at(780, 604, touch),
      );
      fireEvent.pointerMove(days(), at(300, 640, touch));
      expect(now()).toBe(30);
      fireEvent.pointerUp(days(), at(300, 640, touch));
      fireEvent.pointerDown(days(), at(650, 600, touch));
      fireEvent.pointerUp(days(), at(652, 601, touch));
      expect(now()).toBe(65);
    });

    it('keeps out of the way of the buttons and of a second finger', () => {
      fireEvent.pointerDown(screen.getByRole('button'), at(800));
      expect(now()).toBe(88);
      fireEvent.pointerDown(days(), at(400));
      fireEvent.pointerDown(days(), at(900, 300, { pointerId: 2 }));
      fireEvent.pointerMove(days(), at(950, 300, { pointerId: 2 }));
      expect(now()).toBe(40);
    });
  });

  describe('scrolled through', () => {
    const height = 1000;
    let still = false;
    let tell: (isIntersecting: boolean) => void;
    const days = () => document.querySelector<HTMLElement>('.home-days')!;
    const edge = () => edgeOf(days());
    /** So much of the picture has come up from below the screen. */
    const scrollTo = (share: number) => {
      const top = window.innerHeight - share * height;
      days().getBoundingClientRect = () => new DOMRect(0, top, 1000, height);
      fireEvent.scroll(window);
    };
    const comesTo = (where: number) =>
      vi.waitFor(() => expect(edge()).toBeCloseTo(where, 1));
    const at = (clientX: number) => ({ clientX, pointerId: 1, button: 0 });
    const open = () => {
      vi.stubGlobal('matchMedia', () => ({ matches: still }));
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(notify: IntersectionObserverCallback) {
            tell = (isIntersecting) =>
              act(() =>
                notify(
                  [{ isIntersecting } as IntersectionObserverEntry],
                  this as unknown as IntersectionObserver,
                ),
              );
          }
          observe() {}
          disconnect() {}
        },
      );
      render(<TwoDays />);
      tell(true);
    };
    beforeEach(() => {
      still = false;
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('goes evenly with the page, there and back, to the full day', async () => {
      open();
      scrollTo(0.2);
      await comesTo(88);
      scrollTo(0.79);
      await comesTo(44);
      scrollTo(1.1);
      await comesTo(0);
      await vi.waitFor(() =>
        expect(screen.getByRole('slider')).toHaveAttribute(
          'aria-valuenow',
          '0',
        ),
      );
      scrollTo(0.79);
      await comesTo(44);
    });

    it('comes softly: the step of a mouse wheel is not a jump', async () => {
      open();
      scrollTo(0.58);
      await comesTo(88);
      scrollTo(0.79);
      await vi.waitFor(() => expect(edge()).toBeLessThan(88));
      expect(edge()).toBeGreaterThan(50);
      await comesTo(44);
    });

    it('stays under the hand, then goes on from there at the same pace', async () => {
      open();
      scrollTo(0.79);
      await comesTo(44);
      fireEvent.pointerDown(days(), at(700));
      scrollTo(0.82);
      await comesTo(70);
      fireEvent.pointerUp(days(), at(700));
      await comesTo(70);
      expect(days()).not.toHaveAttribute('data-held');
      // 22 is what this much of scrolling takes, by hand or not.
      scrollTo(0.925);
      await comesTo(48);
      scrollTo(0.82);
      await comesTo(70);
    });

    it('starts anew once the picture has left the screen', async () => {
      open();
      scrollTo(0.79);
      fireEvent.pointerDown(days(), at(1000));
      fireEvent.pointerUp(days(), at(1000));
      await comesTo(100);
      tell(false);
      tell(true);
      await comesTo(44);
    });

    it('stands in the middle for a person who asked for less motion', async () => {
      still = true;
      open();
      await comesTo(50);
      scrollTo(1);
      await comesTo(50);
      fireEvent.pointerDown(days(), at(300));
      await comesTo(30);
    });
  });

  it('shows the same people on both days', () => {
    render(<TwoDays />);
    const names = [...document.querySelectorAll('.home-window')].map((day) =>
      [...day.querySelectorAll('strong')].map(({ textContent }) => textContent),
    );
    expect(names).toHaveLength(2);
    expect(names[0]).toEqual(names[1]);
  });
});

describe('a calm moment', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('comes once nobody scrolls, presses or types, and not while something is held', () => {
    const calmed = vi.fn();
    whenCalm(calmed, 200);
    vi.advanceTimersByTime(150);
    fireEvent.scroll(window);
    vi.advanceTimersByTime(150);
    fireEvent.pointerMove(document.body);
    vi.advanceTimersByTime(40);
    fireEvent.pointerDown(document.body);
    vi.advanceTimersByTime(5000);
    expect(calmed).not.toHaveBeenCalled();
    fireEvent.pointerUp(document.body);
    vi.advanceTimersByTime(199);
    expect(calmed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(calmed).toHaveBeenCalledTimes(1);
    fireEvent.scroll(window);
    vi.advanceTimersByTime(1000);
    expect(calmed).toHaveBeenCalledTimes(1);
  });

  it('can be given up', () => {
    const calmed = vi.fn();
    whenCalm(calmed, 200)();
    vi.advanceTimersByTime(1000);
    expect(calmed).not.toHaveBeenCalled();
  });
});
