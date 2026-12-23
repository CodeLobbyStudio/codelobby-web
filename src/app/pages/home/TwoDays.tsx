import { memo, useEffect, type ReactNode, type RefObject } from 'react';
import { MailWindow, ResultsWindow } from './DayWindows';
import { useOnScreen, whenCalm } from './motion';
import { useSplit } from './useSplit';
import { painted, paintedIn } from './painted';

/** The page's own files have come by then, and what plays at its top has begun. */
const aheadMs = 3500;

/**
 * The two pictures are the heaviest files of the page. They are fetched and unpacked ahead, in a calm
 * moment, so they are there however quickly one gets to the end of the page. Not for one who saves
 * data or has a slow connection: there they come as always, when the page is near them.
 */
function usePicturesAhead(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    if (connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? ''))
      return;
    return whenCalm(
      () => {
        for (const picture of box.current?.querySelectorAll('img') ?? []) {
          picture.fetchPriority = 'low';
          picture.loading = 'eager';
          void picture.decode?.().catch(() => undefined);
        }
      },
      400,
      aheadMs,
    );
  }, [box]);
}

/** The grey day slides aside with its frame while its picture stays (home.css), so nothing is painted again. */
const Day = memo(function Day({ kind }: { kind: 'grey' | 'day' }) {
  return (
    <div className="home-day" data-kind={kind}>
      <div className="home-day-picture">
        {/* From 112.5rem on the picture grows no higher (home.css): a wider screen sees more of the lake. */}
        <picture>
          <source
            media="(max-width: 30rem)"
            srcSet={paintedIn(`${kind}-telefon`, [960, 1440])}
            sizes="30rem"
          />
          <source
            media="(min-width: 225rem)"
            srcSet={paintedIn(`${kind}-panorama`, [5250, 7875])}
            sizes="328.125rem"
          />
          <source
            media="(min-width: 112.5rem)"
            srcSet={paintedIn(`${kind}-szeroki`, [3750, 5625])}
            sizes="234.375rem"
          />
          <img
            src={painted(kind, 1760)}
            srcSet={paintedIn(kind, [1760, 2880, 3840])}
            sizes="max(100vw, 80rem)"
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </picture>
        <div className="home-day-window">
          <span className="home-day-name">
            {kind === 'day' ? 'Z CodeLobby' : 'Bez CodeLobby'}
          </span>
          {kind === 'day' ? <ResultsWindow /> : <MailWindow />}
        </div>
      </div>
    </div>
  );
});

/**
 * One class on two days, painted, from the night above it to the river bank the page ends on. The grey
 * day gives way to the other as the page is scrolled, or by hand (useSplit). The handle stays in sight
 * at every height of the picture. `children` stand on the bank.
 */
export function TwoDays({ children }: { children?: ReactNode }) {
  const [box, near] = useOnScreen<HTMLDivElement>({ margin: '10% 0px' });
  const { slider, ...pointer } = useSplit(box, near);
  usePicturesAhead(box);
  return (
    <div className="home-days" ref={box} {...pointer}>
      <Day kind="day" />
      <Day kind="grey" />
      <div
        className="home-days-handle"
        role="slider"
        tabIndex={0}
        aria-label="Porównaj zajęcia bez CodeLobby i z CodeLobby"
        aria-valuemin={0}
        aria-valuemax={100}
        {...slider}
      >
        <i className="home-days-line" />
        <div className="home-days-rail">
          <svg
            data-knob
            viewBox="0 0 24 24"
            width="22"
            height="22"
            aria-hidden="true"
          >
            <path d="M4 12h16M8 8l-4 4 4 4m8-8 4 4-4 4" />
          </svg>
        </div>
      </div>
      <div className="home-meadow">{children}</div>
    </div>
  );
}
