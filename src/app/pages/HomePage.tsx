import { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { Icon } from '../../shared/components/Icon';
import { useSession } from '../../features/auth/session';
import { loadCreateLobbyPage } from '../../features/lobby/createLobbyModule';
import { HistoryMove } from '../historyMove';
import { keptPlace } from '../keptPlace';
import { isFirstPage } from '../pageTransition';
import { RootMark } from '../RootMark';
import { methodPath } from './guide/guides';
import { duskFade, unfoldFade, waysMorph } from './profile/taskMorph';
import { editorCodeAhead } from '../../features/workspace/editorCodeAhead';
import { HowToFilms } from './home/HowToFilms';
import { LivingBackground } from './home/LivingBackground';
import {
  useAtRest,
  useOneByOne,
  useOnScreen,
  wantsStill,
  useEntrance,
} from './home/motion';
import { Night } from './home/Night';
import { SpeedGuess } from './home/SpeedGuess';
import { Stroke } from './home/Stroke';
import { TryEditor } from './home/TryEditor';
import { TwoDays } from './home/TwoDays';
import { dusk } from './home/painted';
import './showcase.css';
import '../codeFont.css';
import './home/home.css';

/** Nothing to wait for: only marks what is clicked as the one that opens (useOpenWhenReady). */
const nothing = () => Promise.resolve();

/**
 * The two ways out. At the top the page goes out softly and the panel of the one picked unfolds; at
 * the end of the page the light base both stand on (`base`) opens into that panel. Without an
 * account the page darkens into signing in (home.css).
 * The form of „Utwórz lobby” is fetched once they have been in sight for a moment, so a click does
 * not wait.
 */
function Ways({ base = false }: { base?: boolean }) {
  const signedIn = useSession().status === 'authenticated';
  const [ways, seen] = useOnScreen<HTMLDivElement>({ once: true });
  const wanted = useAtRest(seen && signedIn);
  useEffect(() => {
    // A failure shows when the page asks for it.
    // The form first (a click waits for it alone), then the code editor's own code, which the
    // editor further down this page needs too.
    if (wanted)
      loadCreateLobbyPage()
        .then(editorCodeAhead)
        .catch(() => undefined);
  }, [wanted]);
  const transition = !signedIn ? duskFade : base ? waysMorph : unfoldFade;
  return (
    <div className="home-ways" ref={ways} data-opens={base || undefined}>
      <TransitionLink
        className="home-way home-way-main"
        to="/lobbies/new"
        ahead={signedIn ? loadCreateLobbyPage : nothing}
        transition={transition}
      >
        Utwórz lobby <Icon name="arrowRight" />
      </TransitionLink>
      <TransitionLink
        className="home-way"
        to="/lobbies/join"
        ahead={nothing}
        transition={transition}
      >
        Dołącz kodem
      </TransitionLink>
    </div>
  );
}

/**
 * One scene from top to bottom: light mist painted over with dusk, the editor and the
 * measurement in the dark itself, and the night that turns into a painted day to end on.
 */
export function HomePage() {
  const location = useLocation();
  const { state } = location;
  const byHistory = useContext(HistoryMove);
  const [straight] = useState(() =>
    byHistory ? keptPlace(location, true) > 0 : !!state?.section,
  );
  const [firstPage] = useState(isFirstPage);
  // Come to from another page: the change itself brings the page out of the dark (styles.css:
  // page-transition-dissolve). Where the browser cannot do that, the short dawn does.
  const [brought] = useState(
    () =>
      !firstPage &&
      document.documentElement.classList.contains('page-transition'),
  );
  const [night] = useState(() => {
    if (!firstPage) return straight || brought ? undefined : 'quick';
    const navigation = window.performance.getEntriesByType?.(
      'navigation',
    )[0] as PerformanceNavigationTiming | undefined;
    // On refresh the visitor has already seen the opening in its light state.
    return navigation?.type === 'reload' ? undefined : 'long';
  });
  const [atOnce] = useState(() => {
    const still = wantsStill();
    // The dark lies over all that is not there yet. Without it the film must be there at once.
    if (firstPage) return still || !night ? 1 : 0;
    // On the way from another page the film is among the first to come out of the dark, and on a
    // very tall screen so is what stands under it.
    return (night || (brought && !straight)) &&
      !still &&
      window.innerHeight < 1150
      ? 1
      : 4;
  });
  /** The pause under the films stops the mist behind them too. */
  const [paused, setPaused] = useState(false);
  /** The page is coming in from another one (home.css): what is heavy waits until it stands. */
  const { entering, holds, gently } = useEntrance(brought && !straight);
  const made = useOneByOne(4, atOnce, holds, gently);
  const [arrived] = useState(state);
  /**
   * The film and the three parts under it: all at once for one who, quicker than they come, picks a
   * section in the header.
   */
  const parts = state !== arrived && state?.section ? 4 : made;
  return (
    <div
      className="landing-page code-lobby-home showcase home"
      data-entering={entering || undefined}
    >
      <RootMark has="home" />
      <section className="home-opening" aria-labelledby="home-title">
        <LivingBackground stopped={paused} waits={entering} />
        <picture>
          <source {...dusk.wide} />
          <img
            className="home-dusk"
            data-first=""
            {...dusk.usual}
            alt=""
            decoding="async"
            draggable={false}
          />
        </picture>
        <div className="home-words">
          <h1 id="home-title">
            <span>Kodujcie razem w&nbsp;Javie.</span>{' '}
            <span>Rywalizujcie na&nbsp;żywo.</span>
          </h1>
          <p>
            Jedno lobby, te same zadania, automatyczne testy i&nbsp;ranking
            najszybszych rozwiązań.
          </p>
          <Ways />
        </div>
        <div className="home-films-place">
          {/* The white window is a plate under what is in it: only the plate moves as the page comes in. */}
          <span className="home-films-shade" aria-hidden="true">
            <i />
          </span>
          <span className="home-films-plate" aria-hidden="true">
            <i />
          </span>
          <HowToFilms filmed={parts > 0} onPause={setPaused} />
        </div>
        {night && <Night quick={night === 'quick'} />}
      </section>

      {parts > 1 && (
        <section
          className="home-part home-part-editor"
          id="edytor"
          tabIndex={-1}
          aria-labelledby="editor-title"
        >
          <TryEditor />
        </section>
      )}

      {parts > 2 && (
        <>
          <Stroke />

          <section
            className="home-part"
            id="ranking"
            tabIndex={-1}
            aria-labelledby="ranking-title"
          >
            <div className="home-head">
              <h2 id="ranking-title">Które rozwiązanie jest szybsze?</h2>
              <div>
                <p>
                  Postaw na jedno i&nbsp;zobacz osiem prawdziwych rund. Tak
                  samo, po sesji, powstaje ranking szybkości: liczy się czas
                  działania kodu, nie to, kto oddał pierwszy.
                </p>
                <p>
                  <TransitionLink to={methodPath}>
                    Jak mierzymy szybkość
                  </TransitionLink>
                </p>
              </div>
            </div>
            <SpeedGuess />
          </section>
        </>
      )}

      {parts > 3 ? (
        <section
          className="home-scene"
          id="dwa-dni"
          tabIndex={-1}
          aria-labelledby="days-title"
        >
          <h2 id="days-title">
            Te same zajęcia, zup<span className="home-l">eł</span>nie inny dzień
          </h2>
          <TwoDays>
            <Ways base />
          </TwoDays>
        </section>
      ) : (
        <div className="home-coming" />
      )}
    </div>
  );
}
